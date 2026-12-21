interface QuizAnswerDetailsProps {
  userAnswer: string;
  correctAnswer: string;
}

export function QuizAnswerDetails({ userAnswer, correctAnswer }: QuizAnswerDetailsProps) {
  return (
    <dl className="quiz-answer-details">
      <div>
        <dt>پاسخ شما</dt>
        <dd dir="auto">{userAnswer.trim() ? userAnswer : "بدون پاسخ"}</dd>
      </div>
      <div>
        <dt>پاسخ درست</dt>
        <dd dir="auto">{correctAnswer}</dd>
      </div>
    </dl>
  );
}
