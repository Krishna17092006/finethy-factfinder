import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { RISK_QUESTIONS, RISK_Q15, Q3_NO_HISTORY_LABEL } from "@/config/questions";
import { EXPERIENCE_LEVELS, INVESTMENT_CLASSES } from "@/lib/types";
import { riskBand } from "@/lib/risk";
import type { AnalysisResult } from "@/lib/types";

/**
 * The PDF for risk-only mode.
 *
 * The full report is built around money facts, so in risk-only mode it would
 * print page after page of empty tables. This prints what was actually asked:
 * the tolerance score, the band, and all 14 answers in the client's words.
 */

const styles = StyleSheet.create({
  page: { paddingTop: 54, paddingBottom: 54, paddingHorizontal: 44, fontFamily: "NotoSans", fontSize: 9.5, color: "#1f2733" },
  confidential: { fontSize: 7.5, letterSpacing: 0.8, color: "#8a94a4", marginBottom: 4 },
  title: { fontSize: 17, fontWeight: "bold", color: "#16233a" },
  subtitle: { fontSize: 9, color: "#6b7689", marginTop: 3 },
  rule: { borderBottomWidth: 1, borderBottomColor: "#d9dfe8", marginTop: 12, marginBottom: 16 },

  identityRow: { flexDirection: "row", marginBottom: 18 },
  identityCell: { flex: 1 },
  label: { fontSize: 7.5, letterSpacing: 0.6, color: "#8a94a4", marginBottom: 2 },
  value: { fontSize: 11, fontWeight: "bold", color: "#16233a" },

  scoreBox: { borderWidth: 1, borderColor: "#c9d4e6", backgroundColor: "#f4f7fc", borderRadius: 4, padding: 14, marginBottom: 14 },
  band: { fontSize: 20, fontWeight: "bold", color: "#2f5aa8" },
  bandNote: { fontSize: 9, color: "#4a5568", marginTop: 4 },

  caution: { borderWidth: 1, borderColor: "#e4c86a", backgroundColor: "#fdf7e3", borderRadius: 4, padding: 11, marginBottom: 14 },
  cautionTitle: { fontSize: 9, fontWeight: "bold", color: "#7a5a12", marginBottom: 3 },
  cautionBody: { fontSize: 8.5, color: "#6d5212", lineHeight: 1.45 },

  sectionHeading: { fontSize: 11, fontWeight: "bold", color: "#16233a", marginTop: 6, marginBottom: 8 },
  qRow: { marginBottom: 9, paddingBottom: 8, borderBottomWidth: 0.5, borderBottomColor: "#e6eaf1" },
  qText: { fontSize: 8.5, color: "#5a6475", lineHeight: 1.4 },
  aRow: { flexDirection: "row", marginTop: 3, alignItems: "flex-start" },
  aText: { fontSize: 9.5, fontWeight: "bold", color: "#16233a", flex: 1 },
  aScore: { fontSize: 8.5, color: "#8a94a4", marginLeft: 8 },
  noteBody: { fontSize: 9, color: "#1f2733", lineHeight: 1.5, marginTop: 2 },
  footer: { position: "absolute", bottom: 26, left: 44, right: 44, fontSize: 7.5, color: "#9aa3b2", textAlign: "center" },
});

const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function RiskOnlyPDF({ submission, analysis, date }: { submission: any; analysis: AnalysisResult; date: string }) {
  const profile = analysis.riskProfile;
  const tolerance = profile?.toleranceScore ?? 0;
  const capacityAssessed = profile?.capacityAssessed !== false;
  const headline = capacityAssessed ? (profile?.finalScore ?? tolerance) : tolerance;

  const experience: string[] = (() => {
    try {
      const v = typeof submission.investmentExperience === "string" ? JSON.parse(submission.investmentExperience) : submission.investmentExperience;
      return Array.isArray(v) ? v.filter((x: unknown): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  })();

  const experienceRows: Array<{ label: string; level: string }> = (() => {
    try {
      const levels = (typeof submission.investmentExperienceLevels === "string"
        ? JSON.parse(submission.investmentExperienceLevels)
        : submission.investmentExperienceLevels) as Record<string, string> | null;
      if (!levels) return [];
      const labelFor = (id: string) => EXPERIENCE_LEVELS.find((l) => l.id === id)?.label ?? id;
      return INVESTMENT_CLASSES.filter((c) => levels[c.id] && levels[c.id] !== "never").map((c) => ({
        label: c.label,
        level: labelFor(levels[c.id]),
      }));
    } catch {
      return [];
    }
  })();

  const noHistory = submission.riskQ3NoHistory === true || submission.riskQ3_neutral === true;
  const extraNote = clean(submission[RISK_Q15.key]) || clean(submission.meetingTopics);

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <Text style={styles.confidential}>CONFIDENTIAL - FOR INTERNAL ADVISORY PREPARATION</Text>
        <Text style={styles.title}>Risk Profile Questionnaire</Text>
        <Text style={styles.subtitle}>Prepared: {date}</Text>
        <View style={styles.rule} />

        <View style={styles.identityRow}>
          <View style={styles.identityCell}>
            <Text style={styles.label}>CLIENT</Text>
            <Text style={styles.value}>{clean(submission.fullName) || "Unnamed client"}</Text>
          </View>
          <View style={styles.identityCell}>
            <Text style={styles.label}>MOBILE</Text>
            <Text style={styles.value}>{clean(submission.mobile) || "-"}</Text>
          </View>
          <View style={styles.identityCell}>
            <Text style={styles.label}>EMAIL</Text>
            <Text style={styles.value}>{clean(submission.email) || "-"}</Text>
          </View>
        </View>

        <View style={{ marginBottom: 14 }}>
          <Text style={styles.label}>INVESTMENT EXPERIENCE</Text>
          {experienceRows.length ? (
            experienceRows.map((r) => (
              <View key={r.label} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
                <Text style={{ fontSize: 9.5, color: "#1f2733" }}>{r.label}</Text>
                <Text style={{ fontSize: 9.5, fontWeight: "bold", color: "#16233a" }}>{r.level}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.value}>{experience.length ? experience.join(", ") : "None recorded"}</Text>
          )}
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.label}>{capacityAssessed ? "RECOMMENDED RISK LEVEL" : "RISK TOLERANCE (WILLINGNESS)"}</Text>
          <Text style={styles.band}>
            {riskBand(headline)} - {headline} of 100
          </Text>
          <Text style={styles.bandNote}>
            From the 14 scored answers, weighted so past behaviour counts more than hypotheticals.
          </Text>
        </View>

        {capacityAssessed ? null : (
          <View style={styles.caution}>
            <Text style={styles.cautionTitle}>Capacity was not assessed</Text>
            <Text style={styles.cautionBody}>
              This questionnaire asked about attitude to risk only. Age, income stability, emergency fund, obligations
              and time horizon were not collected, so this score measures willingness alone. Confirm the client can
              afford this level of risk before acting on it.
            </Text>
          </View>
        )}

        {profile?.consistencyWarning ? (
          <View style={styles.caution}>
            <Text style={styles.cautionTitle}>Answers to probe verbally</Text>
            <Text style={styles.cautionBody}>{profile.consistencyWarning.replace(/ - /g, ": ")}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionHeading}>What the client answered</Text>

        {RISK_QUESTIONS.map((q) => {
          const score = submission[q.key];
          const chosen = typeof score === "number" ? q.options.find((o) => o.score === score) : undefined;
          const answerText =
            q.key === "riskQ3" && noHistory ? Q3_NO_HISTORY_LABEL : chosen?.label ?? "Not answered";
          return (
            <View key={q.key} style={styles.qRow} wrap={false}>
              <Text style={styles.qText}>
                {q.number}. {q.text}
              </Text>
              <View style={styles.aRow}>
                <Text style={styles.aText}>{answerText}</Text>
                <Text style={styles.aScore}>{chosen && !(q.key === "riskQ3" && noHistory) ? `${chosen.score}/5` : "-"}</Text>
              </View>
            </View>
          );
        })}

        {extraNote ? (
          <View style={{ marginTop: 10 }} wrap={false}>
            <Text style={styles.sectionHeading}>In the client&apos;s own words</Text>
            <Text style={styles.qText}>{RISK_Q15.text}</Text>
            <Text style={styles.noteBody}>{extraNote}</Text>
          </View>
        ) : null}

        <Text style={styles.footer} fixed>
          FINETHY LLP - risk profile questionnaire. For assessment only; not binding financial advice.
        </Text>
      </Page>
    </Document>
  );
}
