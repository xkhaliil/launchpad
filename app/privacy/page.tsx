import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, operator } from "@/components/landing/legal-page";
import { APP_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${APP_NAME} handles your personal data.`,
};

/*
 * What Launchpad does with personal data, in plain words. Keep it true to
 * the code: when a feature starts collecting or sharing something new,
 * this page changes with it. A lawyer should review it before launch.
 */

export default function PrivacyPage() {
  const { name } = operator();
  return (
    <LegalPage title="Privacy policy" updated="10 December 2026">
      <p>
        {APP_NAME} helps students and graduates get their CV, LinkedIn, GitHub
        and applications ready for their first job. To do that it keeps the
        information you give it. This page says what that is, why, who else
        handles it, and what you can do about it.
      </p>

      <h2 id="who">Who is responsible</h2>
      <p>
        {name
          ? `${APP_NAME} is run by ${name}, who is responsible for your data under the EU General Data Protection Regulation (GDPR).`
          : `The team running ${APP_NAME} is responsible for your data under the EU General Data Protection Regulation (GDPR).`}{" "}
        For any question about your data, write to <Contact />.
      </p>

      <h2 id="data">What we keep, and why</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address and, if you sign in
          with GitHub or Google, the name, picture and account number they
          share. We need them to let you in (contract, GDPR art. 6(1)(b)).
        </li>
        <li>
          <strong>Your profile and applications:</strong> what you enter or
          import, such as your experience, education, projects, skills, the job
          ads you save, your letters and their dates. This is the service itself
          (contract).
        </li>
        <li>
          <strong>Documents you upload:</strong> stored in a private storage
          space only you can reach through your account (contract).
        </li>
        <li>
          <strong>A CV you import:</strong> the file is read in your browser and
          never uploaded. Only its text is sent, to sort it into profile fields,
          and nothing is saved until you have checked it and said so.
        </li>
        <li>
          <strong>GitHub, if you connect it:</strong> an access token, stored
          encrypted, and what your repositories show publicly or to you, so we
          can suggest improvements. Nothing changes on GitHub until you approve
          it (contract).
        </li>
        <li>
          <strong>Your own AI keys, if you add them:</strong> stored encrypted
          and used only for your own requests. We only ever show their last four
          characters.
        </li>
        <li>
          <strong>Payments:</strong> handled by Stripe. We keep your Stripe
          customer number and the state of your subscription, never card details
          (contract, and tax law for invoices).
        </li>
        <li>
          <strong>When you last used the app,</strong> and security records of
          sign-ins to the admin area, to keep the service running and safe
          (legitimate interest, art. 6(1)(f)). Network addresses in those
          records are stored as a code, not as they are.
        </li>
        <li>
          <strong>Analytics, only if you say yes:</strong> pages visited and
          clicks, to see what to improve (consent, art. 6(1)(a)). See{" "}
          <a href="#cookies">Cookies</a>.
        </li>
      </ul>
      <p>
        We do not sell your data, and nothing you write is used to train AI
        models.
      </p>

      <h2 id="ai">AI and your texts</h2>
      <p>
        When you ask for a draft (a letter, LinkedIn texts, a repository
        description) or import a CV, the facts it needs are sent to an AI
        provider. By default that is Groq or Cloudflare, whose terms do not
        allow them to train on what we send. If you add your own key, your
        request goes to the provider you chose (OpenAI, Anthropic or Google)
        under your agreement with them. Drafts are checked against your profile
        so they do not invent facts, but always read them before you use them.
      </p>

      <h2 id="processors">Who else handles your data</h2>
      <p>
        These services work for us and only use your data to provide their part
        of {APP_NAME}:
      </p>
      <ul>
        <li>
          <strong>Supabase:</strong> sign-in, the database and file storage, in
          the EU (Ireland).
        </li>
        <li>
          <strong>Vercel:</strong> hosting; the app runs in the EU (Dublin).
        </li>
        <li>
          <strong>Groq and Cloudflare:</strong> the AI that writes drafts (see
          above).
        </li>
        <li>
          <strong>Stripe:</strong> payments for Pro.
        </li>
        <li>
          <strong>Resend:</strong> the emails we send you, such as sign-in
          links.
        </li>
        <li>
          <strong>PostHog:</strong> analytics and error reports in the EU, only
          with your consent. Our server also sends it short technical records,
          such as that a payment went through or which AI model answered and how
          fast, never your texts.
        </li>
        <li>
          <strong>GitHub and Google:</strong> only if you sign in with them or
          connect GitHub.
        </li>
      </ul>
      <p>
        Some of these companies are based outside the EU, mostly in the United
        States. Where data leaves the EU, it is protected by the EU Standard
        Contractual Clauses or the EU–US Data Privacy Framework.
      </p>

      <h2 id="keep">How long we keep it</h2>
      <p>
        As long as you have an account. You can delete everything yourself at
        any time in Settings → Your data → Delete all my data. Records the law
        requires us to keep, such as invoices, are kept for as long as it
        requires and no longer.
      </p>

      <h2 id="rights">Your rights</h2>
      <p>You can, at any time:</p>
      <ul>
        <li>
          see the data we hold about you, and get a copy (Settings → Your data →
          Export my data);
        </li>
        <li>correct it, in Profile and Settings;</li>
        <li>delete it (Settings → Your data → Delete all my data);</li>
        <li>
          object to or limit how we use it, and take back a consent you gave;
        </li>
        <li>complain to the data protection authority where you live.</li>
      </ul>
      <p>
        For anything you cannot do in the app, write to <Contact />. We answer
        within one month.
      </p>

      <h2 id="cookies">Cookies</h2>
      <p>
        {APP_NAME} uses cookies that are needed to keep you signed in. These
        cannot be switched off, because the app does not work without them.
      </p>
      <p>
        Analytics cookies (PostHog) are only set if you choose{" "}
        <strong>Allow</strong> when we ask. Until then nothing is tracked. You
        can change your answer at any time with <strong>Cookie settings</strong>{" "}
        at the bottom of the home page.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        When this policy changes, the date at the top changes too. If a change
        matters to you, we tell you by email or in the app before it applies.
        See also the <Link href="/terms">terms of use</Link>.
      </p>
    </LegalPage>
  );
}
