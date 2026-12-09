import {
  contactParts,
  type CvOptions,
  formatMonth,
  range,
  SECTION_NAMES,
  skillGroups,
  visibleSections,
} from "@/lib/core/cv-layout";
import type { Profile } from "@/lib/core/types";

/*
 * The CV as a Word file, built in the browser with docx (MIT): the same
 * one-column, ATS-safe structure as the page, real text, real bullets, the
 * chosen font, colour and page size. The library loads only on click.
 */

const PAGE = {
  a4: { width: 11906, height: 16838 },
  letter: { width: 12240, height: 15840 },
};
/** 16 mm, as on the printed PDF, in twentieths of a point. */
const MARGIN = 907;

export async function cvDocx(
  profile: Profile,
  options: CvOptions,
): Promise<Blob> {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    LevelFormat,
    Packer,
    Paragraph,
    Tab,
    TabStopType,
    TextRun,
  } = await import("docx");

  const t = options.template;
  const font = options.font === "serif" ? "Georgia" : "Arial";
  const accent = (
    t === "modern" || t === "technical" ? options.colour : "#000000"
  )
    .replace("#", "")
    .toUpperCase();
  const scale =
    options.size === "small" ? 0.92 : options.size === "large" ? 1.08 : 1;
  /** Point size → docx half-points. */
  const pt = (points: number) => Math.round(points * scale * 2);
  const body = t === "compact" ? 9.5 : 10;
  const page = PAGE[options.page];
  const width = page.width - MARGIN * 2;
  const centred = t === "elegant";

  const heading = (text: string) =>
    new Paragraph({
      alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { before: t === "compact" ? 160 : 220, after: 60 },
      border:
        t === "technical"
          ? {
              left: {
                style: BorderStyle.SINGLE,
                size: 18,
                color: accent,
                space: 6,
              },
            }
          : {
              bottom: {
                style: BorderStyle.SINGLE,
                size: 6,
                color: accent === "000000" ? "333333" : accent,
                space: 1,
              },
              ...(centred
                ? {
                    top: {
                      style: BorderStyle.SINGLE,
                      size: 4,
                      color: "999999",
                      space: 1,
                    },
                  }
                : {}),
            },
      children: [
        new TextRun({
          text: text.toUpperCase(),
          bold: !centred,
          size: pt(body + 0.5),
          color: accent,
          characterSpacing: centred ? 40 : 10,
        }),
      ],
    });

  const line = (children: InstanceType<typeof TextRun>[], extra = {}) =>
    new Paragraph({ spacing: { after: 20 }, children, ...extra });

  const entry = (left: InstanceType<typeof TextRun>[], dates: string) =>
    new Paragraph({
      spacing: { before: 100, after: 20 },
      tabStops: [{ type: TabStopType.RIGHT, position: width }],
      children: [...left, new TextRun({ children: [new Tab(), dates] })],
    });

  const bullets = (items: string[]) =>
    items
      .map((item) => item.trim())
      .filter(Boolean)
      .map(
        (item) =>
          new Paragraph({
            numbering: { reference: "bullets", level: 0 },
            spacing: { after: 20 },
            children: [new TextRun(item)],
          }),
      );

  const children = [
    new Paragraph({
      alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [
        new TextRun({
          text: profile.fullName,
          bold: !centred,
          size: pt(t === "modern" ? 22 : 20),
          color: t === "modern" ? accent : "000000",
        }),
      ],
    }),
  ];
  if (profile.headline.trim()) {
    children.push(
      new Paragraph({
        alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
        children: [
          new TextRun({
            text: profile.headline,
            size: pt(body + 1),
            color: t === "technical" ? accent : "000000",
          }),
        ],
      }),
    );
  }
  const contact = contactParts(profile);
  if (contact.length) {
    children.push(
      new Paragraph({
        alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 40 },
        children: [
          new TextRun({ text: contact.join(" | "), size: pt(body - 0.5) }),
        ],
      }),
    );
  }

  for (const id of visibleSections(profile, options)) {
    children.push(heading(SECTION_NAMES[id]));
    if (id === "summary")
      children.push(line([new TextRun(profile.summary.trim())]));
    if (id === "skills") {
      if (options.skills === "grouped") {
        for (const [group, names] of skillGroups(profile.skills)) {
          children.push(
            line([
              new TextRun({ text: `${group}: `, bold: true }),
              new TextRun(names.join(", ")),
            ]),
          );
        }
      } else {
        children.push(
          line([
            new TextRun(profile.skills.map((skill) => skill.name).join(", ")),
          ]),
        );
      }
    }
    if (id === "experience") {
      for (const item of profile.experiences) {
        children.push(
          entry(
            [
              new TextRun({ text: item.title, bold: true }),
              new TextRun(
                [item.company, item.location]
                  .filter(Boolean)
                  .map((part) => `, ${part}`)
                  .join(""),
              ),
            ],
            range(item.start, item.end),
          ),
          ...bullets(item.bullets),
        );
      }
    }
    if (id === "projects") {
      for (const item of profile.projects) {
        const link = item.repoUrl || item.liveUrl;
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({ text: item.name, bold: true }),
              new TextRun(
                `${item.tech.length ? ` (${item.tech.join(", ")})` : ""}${link ? ` | ${link}` : ""}`,
              ),
            ],
          }),
        );
        if (item.description.trim())
          children.push(line([new TextRun(item.description.trim())]));
        children.push(...bullets(item.bullets));
      }
    }
    if (id === "education") {
      for (const item of profile.educations) {
        children.push(
          entry(
            [
              new TextRun({
                text: [item.degree, item.field].filter(Boolean).join(" "),
                bold: true,
              }),
              new TextRun(
                `, ${item.school}${item.grade ? ` (grade ${item.grade})` : ""}`,
              ),
            ],
            range(item.start, item.end),
          ),
        );
      }
    }
    if (id === "certifications") {
      for (const item of profile.certifications) {
        children.push(
          line([
            new TextRun(
              `${item.name}, ${item.issuer}, ${formatMonth(item.date)}`,
            ),
          ]),
        );
      }
    }
    if (id === "languages") {
      children.push(
        line([
          new TextRun(
            profile.languages
              .map((language) =>
                language.level
                  ? `${language.name} (${language.level})`
                  : language.name,
              )
              .join(", "),
          ),
        ]),
      );
    }
  }

  const doc = new Document({
    creator: profile.fullName,
    title: `${profile.fullName} CV`,
    styles: {
      default: {
        document: { run: { font, size: pt(body) } },
      },
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 340, hanging: 220 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: page,
            margin: {
              top: MARGIN,
              right: MARGIN,
              bottom: MARGIN,
              left: MARGIN,
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}
