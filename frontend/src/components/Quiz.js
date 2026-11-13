import React, { useState } from 'react';

export default function Quiz({ questions, onComplete }) {
  const [answers, setAnswers]     = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore]         = useState(0);

  const submit = () => {
    let s = 0;
    questions.forEach((q, i) => { if (answers[i] === q.ans) s++; });
    setScore(s);
    setSubmitted(true);
    if (onComplete) onComplete(s);
  };

  return (
    <div>
      {questions.map((q, i) => (
        <div key={i} className="quiz-question">
          <div className="quiz-q-text">{i + 1}. {q.q}</div>
          <div className="quiz-options">
            {q.opts.map((opt, j) => (
              <label key={j} className={`quiz-option
                ${submitted && j === q.ans ? 'correct' : ''}
                ${submitted && answers[i] === j && j !== q.ans ? 'wrong' : ''}
              `}>
                <input type="radio" name={`q${i}`} disabled={submitted}
                  onChange={() => setAnswers({ ...answers, [i]: j })} />
                {opt}
              </label>
            ))}
          </div>
        </div>
      ))}
      {!submitted ? (
        <button className="quiz-submit-btn"
          disabled={Object.keys(answers).length < questions.length}
          onClick={submit}>
          Submit Answers
        </button>
      ) : (
        <div className="quiz-result">
          Score: {score} / {questions.length} —{' '}
          {score >= questions.length * 0.7 ? '✅ Well done!' : '📖 Review theory and try again.'}
        </div>
      )}
    </div>
  );
}