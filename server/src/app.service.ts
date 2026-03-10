import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as cheerio from 'cheerio';
import OpenAI from 'openai';

import * as path from 'path';

const CHAR_LIMIT = 5000;

/** Normalized chat line: "Speaker : message" */
function formatLine(speaker: string, message: string): string {
  const trimmed = [speaker, message].map((s) => String(s).trim()).filter(Boolean);
  return trimmed.length === 2 ? `${trimmed[0]} : ${trimmed[1]}` : '';
}

/** Trim to char limit, oldest messages first (chronological). */
function toPayload(lines: string[], limit: number = CHAR_LIMIT): string {
  let charCount = 0;
  const out: string[] = [];
  for (const line of lines) {
    if (charCount + line.length > limit) break;
    out.push(line);
    charCount += line.length;
  }
  return out.join('\n');
}

@Injectable()
export class AppService {
  /**
   * Accepts raw file content as HTML or JSON (e.g. Messenger/Instagram export).
   * Detects format, parses, normalizes to "Speaker : message" lines, then calls the LLM.
   */
  async processMessage(rawContent: string) {
    const payload = this.normalizeToPayload(rawContent);
    if (!payload.trim()) {
      return { message: 'No messages could be parsed from the file. Try HTML or JSON chat export.' };
    }
    return await this.callApi(payload).catch(console.error);
  }

  /**
   * Detect HTML vs JSON and return a single normalized "Speaker : message" payload.
   */
  normalizeToPayload(rawContent: string): string {
    const trimmed = rawContent.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const parsed = this.parseJsonChat(trimmed);
      if (parsed.length > 0) return toPayload(parsed);
    }
    return toPayload(this.parseHtmlChat(trimmed));
  }

  /**
   * Parse JSON export (e.g. Messenger / Instagram message_1.json style).
   * Supports: { messages: [{ sender_name, content }] } or array of messages.
   */
  parseJsonChat(jsonStr: string): string[] {
    let data: unknown;
    try {
      data = JSON.parse(jsonStr);
    } catch {
      return [];
    }
    const messages: Array<{ sender?: string; content?: string }> = [];
    if (Array.isArray(data)) {
      messages.push(...data);
    } else if (data && typeof data === 'object' && Array.isArray((data as { messages?: unknown }).messages)) {
      messages.push(...(data as { messages: Array<Record<string, unknown>> }).messages);
    } else if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      const thread = obj.thread || obj.conversation || obj.chat;
      const arr = Array.isArray(thread) ? thread : Array.isArray(obj.messages) ? obj.messages : [];
      messages.push(...arr);
    }
    const lines: string[] = [];
    for (const m of messages) {
      if (!m || typeof m !== 'object') continue;
      const sender =
        (m as Record<string, unknown>).sender_name ??
        (m as Record<string, unknown>).sender ??
        (m as Record<string, unknown>).from ??
        (m as Record<string, unknown>).author ??
        '';
      const content =
        (m as Record<string, unknown>).content ??
        (m as Record<string, unknown>).text ??
        (m as Record<string, unknown>).body ??
        (m as Record<string, unknown>).message ??
        '';
      const line = formatLine(String(sender), String(content));
      if (line) lines.push(line);
    }
    return lines;
  }

  /**
   * Parse HTML export (e.g. Facebook Messenger HTML download).
   */
  parseHtmlChat(htmlContent: string): string[] {
    const $ = cheerio.load(htmlContent);
    const lines: string[] = [];

    $('.pam._3-95._2ph-._a6-g.uiBoxWhite.noborder')
      .get()
      .forEach((elem) => {
        const $elem = $(elem);
        const speaker = $elem.find('div._3-95._2pim._a6-h._a6-i').text().trim();
        const message = $elem
          .find('div._3-95._a6-p > div > div:nth-child(2)')
          .text()
          .trim();
        const line = formatLine(speaker, message);
        if (line) lines.push(line);
      });

    return lines;
  }

  async callApi(payload: string) {
    const openai = new OpenAI();

    let opener = '';

    // Read the opener text
    const openerPath = path.resolve(__dirname, '../config/opener.txt');

    try {
      opener = fs.readFileSync(openerPath, 'utf8').trim();
    } catch (error) {
      console.error(`Error reading opener.txt: ${(error as Error).message}`);
    }

    // Load the chat log
    const chatLog = payload;

    // Combine opener and chat log
    const prompt = `${opener}\n\n${chatLog}`;
    const llmModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const response = await openai.chat.completions.create({
      model: llmModel,
      messages: [{ role: 'user', content: prompt }],
    });

    const output =
      response.choices[0]?.message?.content || 'No response received.';

    console.log(output);

    // Find the next available filename
    let fileIndex = 0;
    let fileName = `response_${fileIndex}.txt`;
    while (fs.existsSync(fileName)) {
      fileIndex++;
      fileName = `response_${fileIndex}.txt`;
    }

    // Write the response to the file
    // fs.writeFileSync(fileName, output, 'utf8');
    return { message: output };
    // console.log(`Response saved to ${fileName}`);
  }
}
