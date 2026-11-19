"use client";

import { useState } from "react";
import { Alert, Box, Container, LinearProgress, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import MonoLabel from "@/components/MonoLabel";
import QuestionStep, { ExtrasStep } from "./_components/QuestionStep";
import Results from "./_components/Results";

// Same rule as the backend (builderProfile.js): a question is shown when every question
// in its showIf has one of the wanted answers (for several answers, any of them counts)
const isShown = (question, answers) =>
  Object.entries(question.showIf ?? {}).every(([id, wanted]) =>
    [answers[id]].flat().some((a) => [wanted].flat().includes(a)),
  );

// /builder/recommend: one question per screen (the next ones depend on the answers),
// then a last screen of optional preferences, then up to 3 builds.
export default function RecommendPage() {
  const { data: questions, error } = useApi(() => buildService.questions());
  const [answers, setAnswers] = useState({ budget: 1000 });
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null); // { results, notes, missing }
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  if (error)
    return (
      <Page>
        <Alert severity="error">{error.message}</Alert>
      </Page>
    );
  if (!questions)
    return (
      <Page>
        <Skeleton variant="rounded" height={360} />
      </Page>
    );

  // Recomputed on every answer: choosing "Gaming" brings the game questions in
  const main = questions.filter((q) => q.group !== "extra" && isShown(q, answers));
  const extras = questions.filter((q) => q.group === "extra" && isShown(q, answers));
  const total = main.length + 1; // + the extras screen
  const onExtras = step >= main.length;

  const answer = (id, value) => setAnswers((current) => ({ ...current, [id]: value }));
  const next = () => setStep((s) => Math.min(s + 1, main.length));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  async function submit() {
    setSending(true);
    setSendError("");
    try {
      setResult(await buildService.recommend(answers));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (result) {
    return (
      <Page wide>
        <Results result={result} onRestart={() => setResult(null)} />
      </Page>
    );
  }

  return (
    <Page>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
        <MonoLabel>
          Question {Math.min(step + 1, total)} of {total}
        </MonoLabel>
        {onExtras && <MonoLabel>optional</MonoLabel>}
      </Box>
      <LinearProgress
        variant="determinate"
        value={((step + 1) / total) * 100}
        sx={{ mb: 4, height: 4, borderRadius: 2 }}
      />

      {sendError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {sendError}
        </Alert>
      )}

      {onExtras ? (
        <ExtrasStep
          questions={extras}
          answers={answers}
          onAnswer={answer}
          onBack={back}
          onSubmit={submit}
          sending={sending}
        />
      ) : (
        <QuestionStep
          key={main[step].id}
          question={main[step]}
          value={answers[main[step].id]}
          onAnswer={(value) => answer(main[step].id, value)}
          onNext={next}
          onBack={step > 0 ? back : null}
        />
      )}
    </Page>
  );
}

function Page({ wide = false, children }) {
  return (
    <Container maxWidth={wide ? "lg" : "sm"} sx={{ py: { xs: 4, md: 6 } }}>
      <MonoLabel color="primary.main">/ PC Builder</MonoLabel>
      <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5, mb: 3 }}>
        Get a recommendation
      </Typography>
      {children}
    </Container>
  );
}
