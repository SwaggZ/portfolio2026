// vite.config.js loads this file in Node, where JSX compiles to React.createElement.
import React from "react";
import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

/** Same measurements as the print rules in styles/resume.css, in CSS pixels. */
function createStyles(scale) {
  const px = (value) => value * 0.75 * scale;

  return StyleSheet.create({
    page: {
      paddingVertical: "12mm",
      paddingRight: "12mm",
      paddingLeft: "14mm",
      fontFamily: "Selawik",
      fontSize: px(11.5),
      lineHeight: 1.3,
      color: "#232323",
    },

    header: {
      paddingBottom: px(10),
      marginBottom: px(12),
      borderBottom: `${px(2)} solid #a855f7`,
    },
    name: { fontSize: px(24), fontWeight: 700, color: "#111111", letterSpacing: px(0.2), lineHeight: 1.3 },
    title: { marginTop: px(4), fontSize: px(13), lineHeight: 1.3 },
    contact: { flexDirection: "row", flexWrap: "wrap", gap: px(6), marginTop: px(6) },
    dot: { color: "#777777" },
    link: { color: "#1c1c1c", textDecoration: "none", borderBottom: `${px(1)} solid #c3c3c3` },

    columns: { flexDirection: "row", gap: px(14) },
    main: { width: "61%" },
    side: {
      flex: 1,
      paddingLeft: px(16),
      borderLeft: `${px(2)} solid #d8e3fb`,
    },

    section: { marginBottom: px(9) },
    heading: {
      marginBottom: px(5),
      fontSize: px(11),
      fontWeight: 700,
      letterSpacing: px(1.54),
      textTransform: "uppercase",
      color: "#6f38a3",
    },

    item: { marginBottom: px(7) },
    itemTop: { flexDirection: "row", gap: px(12), alignItems: "flex-start" },
    itemTitle: { flex: 1, fontSize: px(12.5), fontWeight: 700, color: "#0f172a" },
    itemMeta: { marginTop: px(1.5), fontSize: px(11), color: "#3f3f3f" },
    itemSub: { marginTop: px(1) },
    itemText: { marginTop: px(2) },
    itemLinks: { flexDirection: "row", gap: px(10), marginTop: px(3), fontSize: px(11) },

    bullets: { marginTop: px(4) },
    bullet: { flexDirection: "row", marginBottom: px(2) },
    bulletMark: { width: px(16), paddingLeft: px(3) },
    bulletText: { flex: 1 },

    chips: { flexDirection: "row", flexWrap: "wrap", gap: px(5) },
    chip: {
      paddingVertical: px(4),
      paddingHorizontal: px(7),
      borderRadius: px(12),
      border: `${px(1)} solid #c8d7fa`,
      fontSize: px(11),
      color: "#0f172a",
    },
  });
}

export default function ResumePdf({ data, scale = 1 }) {
  const s = createStyles(scale);
  const { header, summary, projects, work, education, skills, hobbies, languages } = data;

  const heading = (text) => (
    <Text style={s.heading} minPresenceAhead={40}>
      {text}
    </Text>
  );

  const bullets = (items) =>
    items.length > 0 && (
      <View style={s.bullets}>
        {items.map((text) => (
          <View key={text} style={s.bullet}>
            <Text style={s.bulletMark}>•</Text>
            <Text style={s.bulletText}>{text}</Text>
          </View>
        ))}
      </View>
    );

  const itemTop = (title, meta) => (
    <View style={s.itemTop}>
      <Text style={s.itemTitle}>{title}</Text>
      <Text style={s.itemMeta}>{meta}</Text>
    </View>
  );

  const position = (p, i) => (
    <View key={i} style={s.item} wrap={false}>
      {itemTop(p.role, `${p.start} – ${p.end}`)}
      <Text style={s.itemSub}>{p.org}</Text>
      {p.description ? <Text style={s.itemText}>{p.description}</Text> : null}
      {bullets(p.bullets)}
    </View>
  );

  return (
    <Document title={`${header.name} - Resume`} author={header.name} language="en">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.name}>{header.name}</Text>
          <Text style={s.title}>{header.title}</Text>
          <View style={s.contact}>
            <Text>{header.location}</Text>
            <Text style={s.dot}>•</Text>
            <Text>{header.email}</Text>
            <Text style={s.dot}>•</Text>
            {header.links.map((l) => (
              <Link key={l.url} src={l.url} style={s.link}>
                {l.label}
              </Link>
            ))}
          </View>
        </View>

        <View style={s.columns}>
          <View style={s.main}>
            <View style={s.section}>
              {heading("Summary")}
              <Text>{summary}</Text>
            </View>

            <View style={s.section}>
              {heading("Key Projects")}
              {projects.map((p) => (
                <View key={p.title} style={s.item} wrap={false}>
                  {itemTop(p.title, p.tags.join(" · "))}
                  {p.subtitle ? <Text style={s.itemSub}>{p.subtitle}</Text> : null}
                  {p.description ? <Text style={s.itemText}>{p.description}</Text> : null}
                  {p.liveUrl || p.sourceUrl ? (
                    <View style={s.itemLinks}>
                      {p.liveUrl ? <Link src={p.liveUrl} style={s.link}>Live</Link> : null}
                      {p.sourceUrl ? <Link src={p.sourceUrl} style={s.link}>Source</Link> : null}
                    </View>
                  ) : null}
                </View>
              ))}
            </View>

            <View style={s.section}>
              {heading("Work Experience")}
              {work.map(position)}
            </View>
          </View>

          <View style={s.side}>
            <View style={s.section}>
              {heading("Education & Certifications")}
              {education.map(position)}
            </View>

            <View style={s.section}>
              {heading("Technical Skills")}
              <View style={s.chips}>
                {skills.map((name) => (
                  <Text key={name} style={s.chip}>
                    {name}
                  </Text>
                ))}
              </View>
            </View>

            <View style={s.section}>
              {heading("Hobbies")}
              {bullets(hobbies)}
            </View>

            <View style={s.section}>
              {heading("Languages")}
              {bullets(languages)}
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
