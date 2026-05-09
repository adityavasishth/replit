export type DoubtFaq = {
  id: number;
  category: string;
  question: string;
  answer: string;
};

export const doubtFaqs: DoubtFaq[] = [
  {
    id: 1,
    category: "Getting started",
    question: "How should I use this doubt-clarification page?",
    answer:
      "Scan the QR code, search for the topic you are confused about, open the matching question, and read the answer carefully. If you still have a doubt, use the ask-a-doubt box to write it down for the teacher.",
  },
  {
    id: 2,
    category: "Class instructions",
    question: "What should I do if my exact question is not listed?",
    answer:
      "Try typing one or two keywords in the search box. If you still cannot find it, submit your doubt in the form at the bottom with your name, class, and the topic.",
  },
  {
    id: 3,
    category: "Study tips",
    question: "How can I understand an answer better?",
    answer:
      "Read the answer once, write the main point in your notebook, and then solve one related example. If you get stuck at a specific step, ask about that step instead of the whole chapter.",
  },
  {
    id: 4,
    category: "Teacher notes",
    question: "Where will the teacher add the final questions and answers?",
    answer:
      "This is a ready-to-edit placeholder. Replace the sample items in client/src/data/doubtFaq.ts with the final questions and answers you want students to see.",
  },
];
