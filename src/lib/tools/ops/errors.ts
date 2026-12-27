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

/** Reports work done so far, 0–1. */
export type Progress = (fraction: number) => void;
