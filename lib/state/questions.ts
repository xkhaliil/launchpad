"use client";

import { confirmAction } from "./confirm";

/*
 * Every question asked before a critical action: one that deletes, replaces,
 * publishes, or writes to another service (GitHub). In one place, so the
 * wording stays the same and nothing critical goes unasked. Each resolves
 * true when the student confirms.
 */

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** "Degree certificate" → "degree certificate" inside a sentence; "CV" stays. */
const inSentence = (label: string) =>
  /^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;

export const ask = {
  /* ------------------------------------------------------------ GitHub --- */

  publishToGithub: (repos: number) =>
    confirmAction({
      title: `Publish to ${plural(repos, "repository", "repositories")} on GitHub?`,
      body: "Their description and topics change on GitHub now, and their README where the suggestion has one. What is there now is saved first, so you can undo each one.",
      confirmLabel: "Publish",
    }),

  undoPublish: (repo: string) =>
    confirmAction({
      title: `Undo the changes on ${repo}?`,
      body: "Its description, topics and README go back on GitHub to what they were before you published.",
      confirmLabel: "Undo on GitHub",
    }),

  disconnectGithub: () =>
    confirmAction({
      title: "Disconnect GitHub?",
      body: "Launchpad forgets your token, the check of your repositories and every suggestion, approved ones included. Nothing changes on GitHub itself.",
      confirmLabel: "Disconnect",
      tone: "danger",
    }),

  updateBio: (bio: string) =>
    confirmAction({
      title: "Update your GitHub bio?",
      body: `Your public GitHub profile will show “${bio}”. You can put the old one back from the GitHub screen.`,
      confirmLabel: "Update bio",
    }),

  restoreBio: () =>
    confirmAction({
      title: "Put your old GitHub bio back?",
      body: "Your GitHub profile shows the bio it had before Launchpad changed it.",
      confirmLabel: "Put it back",
    }),

  writeSuggestionAgain: (repo: string) =>
    confirmAction({
      title: "Write this suggestion again?",
      body: `The current suggestion for ${repo}, with any edits you made, is replaced by a new one.`,
      confirmLabel: "Write again",
    }),

  /* ----------------------------------------------------------- website --- */

  publishWebsite: (url: string) =>
    confirmAction({
      title: "Publish your website?",
      body: `Anyone with your link can see it: ${url}. It shows your profile, projects and contact links, never your phone number. You can unpublish it at any time.`,
      confirmLabel: "Publish",
    }),

  unpublishWebsite: () =>
    confirmAction({
      title: "Take your website offline?",
      body: "People who open your link get a “not found” page until you publish it again.",
      confirmLabel: "Unpublish",
      tone: "danger",
    }),

  /* ------------------------------------------------------ applications --- */

  deleteJob: (title: string, company: string) =>
    confirmAction({
      title: `Delete ${title || "this application"}?`,
      body: `The job ad${company ? ` from ${company}` : ""} and its tailored cover letter are deleted. This cannot be undone.`,
      confirmLabel: "Delete",
      tone: "danger",
    }),

  replaceLetter: () =>
    confirmAction({
      title: "Replace your cover letter?",
      body: "The AI writes a new letter. The current one, with your edits, is replaced.",
      confirmLabel: "Write a new letter",
    }),

  rewriteLinkedin: () =>
    confirmAction({
      title: "Rewrite your LinkedIn texts?",
      body: "The AI writes new texts from your profile. The ones it wrote before are replaced.",
      confirmLabel: "Rewrite",
    }),

  /* ---------------------------------------------------------- documents --- */

  deleteDocument: (label: string, file: string) =>
    confirmAction({
      title: `Delete your ${inSentence(label)}?`,
      body: `${file} is deleted from Launchpad's storage. This cannot be undone.`,
      confirmLabel: "Delete",
      tone: "danger",
    }),

  replaceDocument: (label: string, current: string, next: string) =>
    confirmAction({
      title: `Replace your ${inSentence(label)}?`,
      body: `${current} is deleted and ${next} takes its place.`,
      confirmLabel: "Replace",
    }),

  /* ------------------------------------------------------------ profile --- */

  removeProfileItem: (kind: string, title: string) =>
    confirmAction({
      title: `Remove this ${kind}?`,
      body: `“${title}” is removed from your profile, and so from your CV and website.`,
      confirmLabel: "Remove",
      tone: "danger",
    }),

  /* ----------------------------------------------------------- settings --- */

  deleteAllData: (pro: boolean) =>
    confirmAction({
      title: "Delete all your data?",
      body: `Your profile, CV, applications, documents, GitHub connection, AI keys and website are deleted for good, and your public website goes offline. Export a copy first if you may need it.${pro ? " This does not cancel Pro: cancel it under Plan first, or you keep paying." : ""} You can still sign in and start again.`,
      confirmLabel: "Delete everything",
      tone: "danger",
      typeToConfirm: "DELETE",
    }),

  removeAiKey: (vendor: string) =>
    confirmAction({
      title: `Delete your ${vendor} key?`,
      body: "Launchpad deletes it at once. Your drafts then use another key you added, or Launchpad's free AI.",
      confirmLabel: "Delete key",
      tone: "danger",
    }),

  removeSignIn: (provider: string) =>
    confirmAction({
      title: `Remove ${provider} sign-in?`,
      body: `You will no longer be able to sign in with ${provider}. Your other ways to sign in keep working.`,
      confirmLabel: "Remove",
      tone: "danger",
    }),

  signOutUnsaved: () =>
    confirmAction({
      title: "Sign out with unsaved changes?",
      body: "Some of your latest changes could not be saved yet. Check your connection: signing out now loses them.",
      confirmLabel: "Sign out anyway",
      cancelLabel: "Stay",
      tone: "danger",
    }),
};
