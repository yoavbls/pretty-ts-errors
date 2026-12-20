import { has, invert, objectKeys } from "@pretty-ts-errors/utils";

const parentheses = {
  "(": ")",
  "{": "}",
  "[": "]",
} as const;

const openParentheses = objectKeys(parentheses);
const closeParentheses = Object.values(parentheses);

export function addMissingParentheses(type: string): string {
  const openStack: (typeof openParentheses)[number][] = [];
  const missingClosingChars: string[] = [];
  let activeQuote: "'" | '"' | null = null;
  let escaped = false;

  for (const char of type) {
    if (activeQuote !== null) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === activeQuote) {
        activeQuote = null;
      }
      continue;
    }

    if (char === "'" || char === '"') {
      activeQuote = char;
    } else if (has(openParentheses, char)) {
      openStack.push(char);
    } else if (has(closeParentheses, char)) {
      const lastOpen = openStack[openStack.length - 1];
      if (lastOpen === undefined || parentheses[lastOpen] !== char) {
        // Add the correct opening character before the current closing character
        openStack.push(invert(parentheses)[char]);
      } else {
        openStack.pop();
      }
    }
  }

  // Add the missing closing characters at the end of the string
  while (openStack.length > 0) {
    const openChar = openStack.pop()!;
    const closingChar = parentheses[openChar];
    missingClosingChars.push(closingChar);
  }

  let validType = type;

  // Close the last string if it's not closed
  if (activeQuote !== null) {
    validType += `...${activeQuote}`;
  }

  if (validType.endsWith(":")) {
    validType += "...";
  }

  validType = (validType + "\n..." + missingClosingChars.join("")).replace(
    // Change (param: ...) to (param) => __RETURN_TYPE__ if needed
    /(\([a-zA-Z0-9]*:[^)]*\))/,
    (p1) => `${p1} => ...`
  );

  return validType;
}
