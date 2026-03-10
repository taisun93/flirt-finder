import { useState } from "react";

function FileUpload() {
  const [fileName, setFileName] = useState("No file chosen");
  const [responseMessage, setResponseMessage] = useState<string | null>("This is all just for fun. \
    Don't tank your social life because of this. \n\n Download your instagram info at\
     https://accountscenter.instagram.com/info_and_permissions/dyi/?entry_point=deeplink_screen \n \n \
     Supports .html and .json chat exports (e.g. Messenger or Instagram). ");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setFileName(event.target.files[0].name); // Update label with file name
    } else {
      setFileName("Choose File"); // Reset if no file is selected
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget as HTMLFormElement);

    setResponseMessage("Please Wait")

    const res = await fetch("/process", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setResponseMessage(data.message || "No response received.");
  };

  return (
    <form onSubmit={handleSubmit} className="uploadForm">
      <div className="appTitle">Flirt Finder</div>
      <div className="buttonContainer">
        <label htmlFor="fileInput" className="customFileUpload">
        {fileName}
        </label>
        <input
          type="file"
          name="file"
          id="fileInput"
          onChange={handleFileChange}
          className="hiddenInput"
        />

        {/* Submit Button */}
        <button type="submit" className="submitButton">
          Submit
        </button>
      </div>

      {/* Response Message Display */}
      {responseMessage && (
        <div className="responseMessage">{responseMessage}</div>
      )}
    </form>
  );
}

export default FileUpload;
