import { describe, expect, it } from "vitest";
import { answerConfirm, confirmAction, currentConfirm } from "./confirm";
import { ask } from "./questions";

/* The question store behind the confirmation dialog. */

describe("confirmations", () => {
  it("resolves with the student's answer", async () => {
    const yes = confirmAction({ title: "Delete?", confirmLabel: "Delete" });
    answerConfirm(true);
    await expect(yes).resolves.toBe(true);

    const no = confirmAction({ title: "Delete?", confirmLabel: "Delete" });
    answerConfirm(false);
    await expect(no).resolves.toBe(false);
  });

  it("answers an open question no when another is asked", async () => {
    const first = confirmAction({ title: "First?", confirmLabel: "OK" });
    const second = confirmAction({ title: "Second?", confirmLabel: "OK" });
    await expect(first).resolves.toBe(false);
    answerConfirm(true);
    await expect(second).resolves.toBe(true);
  });

  it("makes deleting everything the hardest to confirm", async () => {
    const question = ask.deleteAllData(true);
    expect(currentConfirm()).toMatchObject({
      tone: "danger",
      typeToConfirm: "DELETE",
    });
    // A Pro student is told the subscription is not cancelled by this.
    expect(String(currentConfirm()?.body)).toContain("does not cancel Pro");
    answerConfirm(false);
    await expect(question).resolves.toBe(false);
    expect(currentConfirm()).toBeNull();
  });

  it("names documents in the middle of a sentence", async () => {
    const question = ask.deleteDocument("Degree certificate", "degree.pdf");
    expect(currentConfirm()?.title).toBe("Delete your degree certificate?");
    answerConfirm(false);
    await question;
  });
});
