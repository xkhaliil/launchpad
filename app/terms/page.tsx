import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, operator } from "@/components/landing/legal-page";
import { PRO_PRICE } from "@/lib/core/plans";
import { APP_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `The terms for using ${APP_NAME}.`,
};

/*
 * The terms of use, in plain words. Keep them true to the product (the
 * Pro price comes from lib/core/plans.ts). A lawyer should review them
 * before launch.
 */

export default function TermsPage() {
  const { name } = operator();
  return (
    <LegalPage title="Terms of use" updated="10 December 2026">
      <p>
        These terms apply when you use {APP_NAME}
        {name ? `, run by ${name}` : ""}. By creating an account you accept
        them. How we handle your data is in the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2 id="service">What {APP_NAME} does</h2>
      <p>
        {APP_NAME} helps you build your CV, cover letters, LinkedIn texts,
        GitHub profile and personal website from one profile, checks them, and
        helps you track your job applications.
      </p>

      <h2 id="account">Your account</h2>
      <ul>
        <li>
          Give true information about yourself, and keep your sign-in to
          yourself.
        </li>
        <li>You are responsible for what happens in your account.</li>
        <li>You can delete your account and data at any time in Settings.</li>
      </ul>

      <h2 id="content">Your content</h2>
      <ul>
        <li>
          What you write and upload stays yours. You allow us to store and
          process it only to provide {APP_NAME} to you.
        </li>
        <li>
          Suggestions and drafts, including those written by AI, are a starting
          point. Read and correct them before you use them: you decide what you
          send to employers, and you are responsible for it being true.
        </li>
        <li>
          {APP_NAME} only changes things outside the app, such as your GitHub
          repositories or your public website, when you approve or publish them.
        </li>
      </ul>

      <h2 id="use">Fair use</h2>
      <p>
        Do not use {APP_NAME} to break the law, to mislead employers, to upload
        content that is not yours to share, or to disrupt the service or other
        people&apos;s use of it. We may suspend an account that does.
      </p>

      <h2 id="pro">Pro</h2>
      <ul>
        <li>
          {APP_NAME} is free to use. Pro costs {PRO_PRICE.label}, paid through
          Stripe, and renews every month until you cancel.
        </li>
        <li>
          Cancel at any time in Settings → Plan. Pro stays active until the end
          of the month you paid for, and is not renewed after that.
        </li>
        <li>
          If you live in the EU, you may withdraw from Pro within 14 days of
          subscribing: write to <Contact />.
        </li>
        <li>
          If the price of Pro changes, the new price is for new subscriptions:
          yours keeps the price you signed up at.
        </li>
      </ul>

      <h2 id="availability">Availability</h2>
      <p>
        We work to keep {APP_NAME} running and your data safe, but cannot
        promise it is never interrupted. Features may change as the product
        improves; we tell you in advance about changes that take something away
        from Pro.
      </p>

      <h2 id="liability">Responsibility</h2>
      <p>
        {APP_NAME} helps you prepare, but cannot promise interviews or job
        offers. Within what the law allows, we are not responsible for indirect
        losses. Nothing in these terms limits rights you have as a consumer
        under the law where you live.
      </p>

      <h2 id="changes">Changes</h2>
      <p>
        When these terms change, the date at the top changes too. We tell you
        about important changes by email or in the app before they apply. If you
        do not agree, you can delete your account.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about these terms: write to <Contact />.
      </p>
    </LegalPage>
  );
}
