"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Container, LinearProgress, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import MonoLabel from "@/components/MonoLabel";
import QuestionStep, { ExtrasStep } from "./_components/QuestionStep";
import ReviewStep from "./_components/ReviewStep";
import Results from "./_components/Results";

// Same rule as the backend (builderProfile.js): a question is shown when every question
// in its showIf has one of the wanted answers (for several answers, any of them counts)
const isShown = (question, answers) =>
  Object.entries(question.showIf ?? {}).every(([id, wanted]) =>
    [answers[id]].flat().some((a) => [wanted].flat().includes(a)),
  );

// The answers so far, kept in the browser so a refresh doesn't start over
const SAVED_KEY = "builderAnswers";

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) ?? null;
  } catch {
    return null;
  }
}

// /builder/recommend: one question per screen (the next ones depend on the answers),
// then a screen of optional preferences, then a summary of every answer (each one can be
// changed from there), then up to 3 builds.
export default function RecommendPage() {
  const { data: questions, error } = useApi(() => buildService.questions());
  const [answers, setAnswers] = useState(() => readSaved()?.answers ?? { budget: 1000 });
  const [step, setStep] = useState(() => readSaved()?.step ?? 0);
  const [result, setResult] = useState(null); // { results, notes, missing }
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify({ answers, step }));
    } catch {
      // storage blocked (private mode...): just not remembered
    }
  }, [answers, step]);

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
  // Steps: the main questions, then the extras screen, then the summary
  const extrasStep = main.length;
  const reviewStep = main.length + 1;
  const total = main.length + 2;
  // A saved step can be past the end when the answers changed the questions
  const current = Math.min(step, reviewStep);

  const answer = (id, value) => setAnswers((all) => ({ ...all, [id]: value }));
  const next = () => setStep(Math.min(current + 1, reviewStep));
  const back = () => setStep(Math.max(current - 1, 0));
  // From the summary: back to the screen of that question
  const edit = (question) => {
    const index = main.findIndex((q) => q.id === question.id);
    setStep(index >= 0 ? index : extrasStep);
  };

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
          {current === reviewStep
            ? "Summary"
            : current === extrasStep
              ? "Preferences"
              : `Question ${current + 1} of ${main.length}`}
        </MonoLabel>
        {current === extrasStep && <MonoLabel>optional</MonoLabel>}
      </Box>
      <LinearProgress
        variant="determinate"
        value={((current + 1) / total) * 100}
        sx={{ mb: 4, height: 4, borderRadius: 2 }}
      />

      {sendError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {sendError}
        </Alert>
      )}

      {current === reviewStep ? (
        <ReviewStep
          questions={[...main, ...extras]}
          answers={answers}
          onEdit={edit}
          onBack={back}
          onSubmit={submit}
          sending={sending}
        />
      ) : current === extrasStep ? (
        <ExtrasStep
          questions={extras}
          answers={answers}
          onAnswer={answer}
          onBack={back}
          onNext={next}
        />
      ) : (
        <QuestionStep
          key={main[current].id}
          question={main[current]}
          value={answers[main[current].id]}
          onAnswer={(value) => answer(main[current].id, value)}
          onNext={next}
          onBack={current > 0 ? back : null}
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
