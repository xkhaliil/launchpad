import type { ReactElement } from "react";
import { PLANS, PRO_PRICE } from "@/lib/core/plans";
import {
  Button,
  Checklist,
  Code,
  Divider,
  EmailLayout,
  Eyebrow,
  FallbackLink,
  Heading,
  Paragraph,
  Small,
  Steps,
  Summary,
} from "./ui";

/*
 * Every email Launchpad sends: the subject and the content together. Short,
 * plain words; one button; the link written out for when buttons fail.
 */

export type Email = { subject: string; react: ReactElement };

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/* ------------------------------------------------------------ sign-in --- */

export type LinkKind = "login" | "signup" | "invite" | "recovery";

const SIGN_IN: Record<
  LinkKind,
  {
    subject: string;
    label: string;
    heading: string;
    text: string;
    button: string;
  }
> = {
  login: {
    subject: "Your Launchpad sign-in link",
    label: "Sign in",
    heading: "Here is your sign-in link",
    text: "Use the button to sign in to Launchpad. It works once and expires in an hour.",
    button: "Sign in to Launchpad",
  },
  signup: {
    subject: "Confirm your email to start with Launchpad",
    label: "Welcome",
    heading: "Confirm your email, and you are in",
    text: "One click starts your account: your profile, CV and applications all begin here. The link works once and expires in an hour.",
    button: "Confirm my email",
  },
  invite: {
    subject: "You are invited to Launchpad",
    label: "Invitation",
    heading: "You are invited to Launchpad",
    text: "Launchpad gets computer-science graduates ready to apply: one profile behind a CV, letters, GitHub and LinkedIn. Accept to create your account.",
    button: "Accept the invitation",
  },
  recovery: {
    subject: "Get back into Launchpad",
    label: "Account",
    heading: "Get back into your account",
    text: "Use the button to sign in again. It works once and expires in an hour.",
    button: "Sign in to Launchpad",
  },
};

export function signInEmail({
  link,
  kind,
  email,
}: {
  link: string;
  kind: LinkKind;
  email: string;
}): Email {
  const copy = SIGN_IN[kind];
  return {
    subject: copy.subject,
    react: (
      <EmailLayout
        preview={copy.text}
        label={copy.label}
        footer={`You got this email because someone entered ${email} on Launchpad. If it was not you, ignore it: nothing happens without the link.`}
      >
        <Eyebrow>{copy.label}</Eyebrow>
        <Heading>{copy.heading}</Heading>
        <Paragraph>{copy.text}</Paragraph>
        <Button href={link}>{copy.button}</Button>
        <Divider />
        <FallbackLink href={link} />
      </EmailLayout>
    ),
  };
}

/* ------------------------------------------------------- email change --- */

export function emailChangeEmail({
  link,
  newEmail,
  to,
}: {
  link: string;
  newEmail: string;
  /** "current": the address being replaced; "new": the one coming in. */
  to: "current" | "new";
}): Email {
  const text =
    to === "new"
      ? `Confirm that ${newEmail} is the address you want to sign in with from now on.`
      : `Someone asked to change your sign-in email to ${newEmail}. Confirm it here if it was you.`;
  return {
    subject:
      to === "new"
        ? "Confirm your new Launchpad email"
        : "Confirm the change of your Launchpad email",
    react: (
      <EmailLayout
        preview={text}
        label="Account"
        footer="You got this email because of a change to your Launchpad account. If you did not ask for it, ignore this email and nothing changes."
      >
        <Eyebrow>Your account</Eyebrow>
        <Heading>
          {to === "new" ? "Confirm your new email" : "Confirm the change"}
        </Heading>
        <Paragraph>{text}</Paragraph>
        <Button href={link}>Confirm the change</Button>
        <Divider />
        <FallbackLink href={link} />
      </EmailLayout>
    ),
  };
}

/* --------------------------------------------------------------- code --- */

export function codeEmail({ code }: { code: string }): Email {
  return {
    subject: `Your Launchpad code: ${code}`,
    react: (
      <EmailLayout
        preview={`Your code is ${code}. It works once.`}
        label="Security"
        footer="You got this email because Launchpad asked to confirm it is you. If you did not, ignore it."
      >
        <Eyebrow>Confirm it is you</Eyebrow>
        <Heading>Your one-time code</Heading>
        <Paragraph>Enter this code in Launchpad. It works once.</Paragraph>
        <Code>{code}</Code>
      </EmailLayout>
    ),
  };
}

/* ------------------------------------------------------------- notice --- */

export function securityNoticeEmail({
  title,
  text,
  appUrl,
}: {
  title: string;
  text: string;
  appUrl: string;
}): Email {
  return {
    subject: title,
    react: (
      <EmailLayout
        preview={text}
        label="Security"
        footer="We tell you about every change to how you sign in."
      >
        <Eyebrow>Your account</Eyebrow>
        <Heading>{title}</Heading>
        <Paragraph>{text}</Paragraph>
        <Paragraph>
          If this was not you, open Launchpad and check your ways to sign in.
        </Paragraph>
        <Button href={`${appUrl}/settings#sign-in`}>Check my account</Button>
      </EmailLayout>
    ),
  };
}

/* ------------------------------------------------------------ welcome --- */

export function welcomeEmail({
  name,
  appUrl,
}: {
  name: string;
  appUrl: string;
}): Email {
  const first = firstName(name);
  return {
    subject: `Welcome to Launchpad, ${first}`,
    react: (
      <EmailLayout
        preview="Three steps from a blank profile to your first tailored application."
        label="Welcome"
        footer="You got this email because you created a Launchpad account."
      >
        <Eyebrow>Welcome</Eyebrow>
        <Heading>You are set up, {first}.</Heading>
        <Paragraph>
          Launchpad turns one profile into everything an application needs: a CV
          that passes ATS checks, cover letters, a tidy GitHub and a strong
          LinkedIn. Three steps get you most of the way.
        </Paragraph>
        <Steps
          items={[
            {
              title: "Fill in your profile",
              text: "Experience, projects and skills. Every document is built from it.",
              href: `${appUrl}/profile`,
            },
            {
              title: "Check your CV",
              text: "See your ATS score and fix what it flags.",
              href: `${appUrl}/cv`,
            },
            {
              title: "Add a job ad",
              text: "Paste one and see how well you match before you apply.",
              href: `${appUrl}/jobs`,
            },
          ]}
        />
        <Button href={`${appUrl}/dashboard`}>Open my dashboard</Button>
      </EmailLayout>
    ),
  };
}

/* ---------------------------------------------------------------- Pro --- */

export function proWelcomeEmail({
  name,
  appUrl,
  renewsOn,
}: {
  name: string;
  appUrl: string;
  /** "19 December 2026", or null when not known yet. */
  renewsOn: string | null;
}): Email {
  const first = firstName(name);
  const pro = PLANS.find((plan) => plan.id === "pro");
  return {
    subject: "You are on Launchpad Pro",
    react: (
      <EmailLayout
        preview={`Pro is on. ${PRO_PRICE.label}, cancel any time.`}
        label="Pro"
        footer="You got this email because you upgraded to Pro. Stripe sends your receipt separately."
      >
        <Eyebrow>Pro</Eyebrow>
        <Heading>Thank you, {first}. Pro is on.</Heading>
        <Paragraph>Everything below is unlocked from now on.</Paragraph>
        <Checklist
          items={(pro?.features ?? []).filter(
            (feature) => feature !== "Everything in Free",
          )}
        />
        <Summary
          rows={[
            ["Plan", "Launchpad Pro"],
            ["Price", PRO_PRICE.label],
            ...(renewsOn ? [["Renews on", renewsOn] as [string, string]] : []),
          ]}
        />
        <Button href={`${appUrl}/jobs`}>Tailor an application</Button>
        <Small>
          Change your card, see invoices or cancel any time in{" "}
          <a href={`${appUrl}/settings#plan`} style={{ color: "#9a3412" }}>
            Settings, under Plan
          </a>
          . Pro stays on until the paid month ends.
        </Small>
      </EmailLayout>
    ),
  };
}
