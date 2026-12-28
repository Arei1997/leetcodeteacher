import type { Exercise } from '../../types'
import { CodeBlock } from '../components/CodeBlock'
import { Icon } from '../components/Icon'
import { RichText } from '../components/RichText'
import { parameterNames } from '../lib/signature'
import { Breakdown } from './Breakdown'
import { Difficulty } from './Difficulty'

interface ProblemViewProps {
  exercise: Exercise
  number: number
  solved: boolean
}

export function ProblemView({ exercise, number, solved }: ProblemViewProps) {
  const names = parameterNames(exercise.starterCode, exercise.functionName)

  return (
    <article className="problem">
      <header className="problem-head">
        <h1>
          {number}. {exercise.title}
        </h1>
        {solved && (
          <span className="solved-mark">
            Solved <Icon name="check" />
          </span>
        )}
      </header>
      <div className="problem-tags">
        <Difficulty value={exercise.difficulty} />
        {exercise.leetcodeUrl && (
          <a className="tag" href={exercise.leetcodeUrl} target="_blank" rel="noopener noreferrer">
            Try the original on LeetCode <Icon name="external" size={13} />
          </a>
        )}
      </div>

      <RichText text={exercise.prompt} paragraphs />

      {exercise.tests.slice(0, 2).map((test, i) => (
        <section key={i} className="example">
          <h2>Example {i + 1}</h2>
          <dl>
            <dt>Input:</dt>
            <dd>{test.args.map((arg, a) => `${names[a] ?? 'input'} = ${JSON.stringify(arg)}`).join(', ')}</dd>
            <dt>Output:</dt>
            <dd>{JSON.stringify(test.expected)}</dd>
          </dl>
        </section>
      ))}

      <Breakdown exercise={exercise} />

      <div className="disclosures">
        {exercise.hints.map((hint, i) => (
          <details key={i}>
            <summary>Hint {i + 1}</summary>
            <div className="disclosure-body">
              <RichText text={hint} />
            </div>
          </details>
        ))}
        <details className="solution">
          <summary>
            <span className="solution-show">
              <Icon name="eye" /> Show solution
            </span>
            <span className="solution-hide">
              <Icon name="eyeOff" /> Hide solution
            </span>
          </summary>
          <div className="disclosure-body">
            <CodeBlock code={exercise.solution} />
            <RichText text={exercise.solutionNotes} paragraphs />
            <p>
              Time <code className="inline-code">{exercise.complexity.time}</code>, space{' '}
              <code className="inline-code">{exercise.complexity.space}</code>.{' '}
              <RichText text={exercise.complexity.why} />
            </p>
          </div>
        </details>
      </div>
    </article>
  )
}
