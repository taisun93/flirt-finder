import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as cheerio from 'cheerio';
import Together from 'together-ai';

import * as path from 'path';

@Injectable()
export class AppService {
  async processMessage(htmlContent: string) {
    
    const $ = cheerio.load(htmlContent);

    const charLimit = 5000; // Set your character limit
    let charCount = 0;
    const messages: string[] = [];

    // Select each message block in reverse order
    $('.pam._3-95._2ph-._a6-g.uiBoxWhite.noborder')
      .get()
      .reverse()
      .forEach((elem) => {
        if (charCount >= charLimit) return; // Stop looping when the limit is reached

        const $elem = $(elem);
        const speaker = $elem.find('div._3-95._2pim._a6-h._a6-i').text().trim();
        const message = $elem
          .find('div._3-95._a6-p > div > div:nth-child(2)')
          .text()
          .trim();

        if (speaker && message) {
          const formattedMessage = `${speaker} : ${message}`;

          // Check if adding this message exceeds the limit
          if (charCount + formattedMessage.length > charLimit) return;

          messages.push(formattedMessage);
          charCount += formattedMessage.length;
        }
      });

    const payload: string = messages.reverse().join('\n');

    return await this.callApi(payload).catch(console.error);
  }

  async callApi(payload: string) {
    const together = new Together();

    let opener = '';

    // Read the opener text
    // const opener = fs.readFileSync('opener.txt', 'utf8').trim();
    const openerPath = path.resolve(__dirname, '../config/opener.txt');

    try {
      opener = fs.readFileSync(openerPath, 'utf8').trim();
    } catch (error) {
      console.error(`Error reading opener.txt: ${error.message}`);
    }

    // Load the chat log
    const chatLog = payload;

    // Combine opener and chat log
    const prompt = `${opener}\n\n${chatLog}`;
    // const llmModel = "deepseek-ai/DeepSeek-R1"
    const llmModel = "meta-llama/Llama-3.3-70B-Instruct-Turbo"

    const response = await together.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: llmModel,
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
