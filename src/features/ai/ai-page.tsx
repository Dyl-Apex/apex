import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { Operations } from '@/operations/model'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/status-badge'
import { toast } from '@/components/ui/toast-manager'
import { answerText, askOperations, suggestedQuestions, type AssistantAnswer } from './assistant'
import { ShiftHandover } from './shift-handover'
import './ai.css'

type Response = { question: string; source: Operations; generatedAt: string; answer: AssistantAnswer }

export function ApexAi({ state }: { state: Operations }) {
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState<Response | null>(null)
  const answerHeading = useRef<HTMLHeadingElement>(null)
  const stale = response !== null && response.source !== state
  function ask(prompt: string) {
    if (!prompt.trim()) return
    setQuestion(prompt)
    setResponse({ question: prompt.trim(), source: state, generatedAt: new Date().toISOString(), answer: askOperations(prompt, state) })
    requestAnimationFrame(() => answerHeading.current?.focus({ preventScroll: true }))
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); ask(question) }
  async function copyAnswer() {
    if (!response) return
    try {
      await navigator.clipboard.writeText(answerText(response.question, response.answer, response.generatedAt))
      toast.add({ title: 'Answer copied.', type: 'success' })
    } catch {
      toast.add({ title: 'Answer could not be copied.', description: 'Select the answer text to copy it manually.', type: 'error', timeout: 0 })
    }
  }
  return <div className="ai-page">
    <div className="page-heading"><div><h1>Apex AI</h1><p>Find records, review priorities and prepare your next handover.</p></div></div>
    <p className="summary-context">Local operational assistant · Rule-based answers from browser-local OTR and Shop records, including editable starter records. No AI provider or live Rail feed is connected. Questions are not sent anywhere or saved after leaving this page.</p>
    <section className="panel ai-workbench" aria-labelledby="assistant-title">
      <div><h2 id="assistant-title">Ask operations</h2><p className="summary-context">Use a suggested question, or try “Find TRL-482”, “Find Calgary” or “Show completed orders”. Each answer is a fresh snapshot; follow-up questions must stand on their own.</p></div>
      <div className="ai-suggestions" aria-label="Suggested questions">{suggestedQuestions.map(prompt => <Button key={prompt} variant="outline" onClick={() => ask(prompt)}>{prompt}</Button>)}</div>
      <form className="ai-question" onSubmit={submit}>
        <div><Label htmlFor="operations-question">Your operational question</Label><Input id="operations-question" value={question} maxLength={200} required onChange={event => setQuestion(event.target.value)} placeholder="Find a unit, location or record reference" /></div>
        <Button type="submit" disabled={!question.trim()}>Ask assistant</Button>
      </form>
      {response && <section className="ai-answer" aria-labelledby="answer-title">
        <h3 id="answer-title" tabIndex={-1} ref={answerHeading}>{response.answer.title}</h3>
        <p className="ai-asked">{response.question}</p>
        <p>{response.answer.summary}</p>
        <p className="summary-context">Generated <time dateTime={response.generatedAt}>{new Date(response.generatedAt).toLocaleString()}</time> · Current record statuses at generation.</p>
        {stale && <p role="status" className="error">Records have changed. Refresh this answer before using it.</p>}
        {response.answer.records.length > 0 && <ul className="records ai-source-records">{response.answer.records.map(record => <li key={record.path}>
          <div><Link className="inline-link" to={record.path}><strong>{record.unit}</strong></Link><span>{record.detail}</span><span>{record.id}</span></div><StatusBadge status={record.status} />
        </li>)}</ul>}
        {response.answer.total > response.answer.records.length && <p>Showing {response.answer.records.length} of {response.answer.total} matching records. Open the <Link className="inline-link" to="/otr">OTR queue</Link> or <Link className="inline-link" to="/shop">Shop queue</Link> for the full list.</p>}
        <div className="ai-answer-actions"><Button variant="outline" onClick={() => ask(response.question)}>Refresh answer</Button><Button variant="outline" onClick={copyAnswer} disabled={stale}>Copy answer</Button><Link className="inline-link" to="/reports">Open operational reports</Link></div>
      </section>}
    </section>
    <ShiftHandover state={state} />
  </div>
}
