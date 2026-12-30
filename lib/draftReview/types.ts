type Answer = "1" | "2" | "3" | "4";

export type ReviewRow =
  | [key: Answer, reason1: string, reason2: string, reason3: string, reason4: string, translation: string]
  | [key: Answer, order: string, explanation: string, translation: string];
