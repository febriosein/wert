/** An error whose message is written for the user and can be shown as it is. */
export class ToolError extends Error {
  code: ToolErrorCode;
  constructor(message: string, code: ToolErrorCode = "input") {
    super(message);
    this.name = "ToolError";
    this.code = code;
  }
}

export type ToolErrorCode = "input" | "locked" | "broken";

export const wrongPassword = () => new ToolError("Sandinya salah. Periksa huruf besar dan kecilnya, lalu coba lagi.", "input");

/** Reports work done so far, 0–1. */
export type Progress = (fraction: number) => void;
