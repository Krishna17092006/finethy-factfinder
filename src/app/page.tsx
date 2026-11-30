import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { StartButton } from "@/components/site/StartButton";
import { RISK_ONLY } from "@/config/mode";
import { startIntake } from "./actions";

const FULL_TOPICS = [
  { title: "You and your family", detail: "Who depends on your income" },
  { title: "Income and expenses", detail: "Rough monthly figures are fine" },
  { title: "What you own", detail: "Savings, funds, property, gold" },
  { title: "What you owe", detail: "Loans, EMIs and card balances" },
  { title: "Insurance", detail: "Life and health cover you already have" },
  { title: "Your goals", detail: "What you are saving for, and by when" },
  { title: "How you think about money", detail: "14 quick multiple-choice questions" },
  { title: "Wrap-up", detail: "Anything you want to talk about" },
];

const RISK_TOPICS = [
  { title: "Who you are", detail: "Just your name, so we know whose answers these are" },
  { title: "Your investment experience", detail: "What you've invested in before, and how much" },
  { title: "How you think about money", detail: "14 quick multiple-choice questions" },
  { title: "Wrap-up", detail: "Anything you want to talk about" },
];

const TOPICS = RISK_ONLY ? RISK_TOPICS : FULL_TOPICS;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ busy?: string }> }) {
  const { busy } = await searchParams;

  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:pb-24 lg:pt-24">
          <div className="max-w-xl">
            <h1 className="font-wide text-[2.5rem] font-bold leading-[1.05] tracking-[-0.02em] sm:text-6xl">
              {RISK_ONLY ? "Before we meet, tell us how you see risk." : "Before we meet, tell us where you stand."}
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-brand-bodyText">
              {RISK_ONLY
                ? "Answer 14 short multiple-choice questions about how you think about money and risk, so your FINETHY advisor knows where to start. It takes about 5 minutes. There are no amounts to look up and no documents needed."
                : "Answer a few short questions about your money so your FINETHY advisor can prepare a personal review before your consultation. It takes about 10 minutes, and approximate answers are perfectly fine."}
            </p>

            {busy ? (
              <p role="alert" className="mt-6 rounded-lg border border-health-yellow-line bg-health-yellow-bg px-4 py-3 text-[15px] text-health-yellow">
                Too many forms were started from this connection. Wait a few minutes, then try again.
              </p>
            ) : null}

            <form action={startIntake} className="mt-8">
              <StartButton />
            </form>

            <ul className="mt-10 space-y-3 text-[15px] text-brand-bodyText">
              <li className="flex gap-3">
                <Dot />
                Your answers save as you go, so you can stop and come back on the same device.
              </li>
              <li className="flex gap-3">
                <Dot />
                Only the FINETHY team sees what you share.
              </li>
            </ul>
          </div>

          <div className="lg:pt-3">
            <h2 className="text-lg font-semibold">What we will ask about</h2>
            <ol className="mt-5 border-t border-brand-border">
              {TOPICS.map((t, i) => (
                <li key={t.title} className="grid grid-cols-[2.25rem_1fr] items-baseline gap-x-3 border-b border-brand-border py-3.5">
                  <span className="tabular font-wide text-lg font-bold text-brand-orange-deep">{i + 1}</span>
                  <span>
                    <span className="block font-semibold text-brand-darkText">{t.title}</span>
                    <span className="block text-[15px] text-brand-mutedText">{t.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function Dot() {
  return <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />;
}
