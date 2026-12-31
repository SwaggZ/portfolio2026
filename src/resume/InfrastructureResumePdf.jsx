import React from "react";
import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

function makeStyles(scale) {
  const pt = (n) => n * scale;
  return StyleSheet.create({
    page: { fontFamily: "Selawik", fontSize: pt(10), lineHeight: 1.23, color: "#17212b", padding: "12mm" },
    name: { fontSize: pt(23), lineHeight: 1.3, fontWeight: 700, color: "#102536" },
    title: { fontSize: pt(13), lineHeight: 1.3, fontWeight: 700, marginTop: pt(3) },
    contact: { flexDirection: "row", flexWrap: "wrap", gap: pt(7), marginTop: pt(5), marginBottom: pt(12) },
    link: { color: "#14556c", textDecoration: "underline" },
    section: { marginBottom: pt(8) },
    heading: { fontSize: pt(11), fontWeight: 700, color: "#14556c", borderBottom: "0.6 solid #b6c8d0", paddingBottom: pt(2), marginBottom: pt(5) },
    skill: { marginBottom: pt(2) },
    strong: { fontWeight: 700 },
    role: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: pt(8) },
    roleTitle: { flex: 1, fontWeight: 700 },
    date: { fontSize: pt(9), color: "#475569" },
    org: { color: "#475569", marginTop: pt(1) },
    item: { marginBottom: pt(5) },
    bullet: { flexDirection: "row", marginTop: pt(2) },
    mark: { width: pt(10) },
    body: { flex: 1 },
  });
}

export default function InfrastructureResumePdf({ data, scale = 1 }) {
  const s = makeStyles(scale);
  const { header, summary, skills, work, projects, education, languages } = data;
  const heading = (text) => <Text style={s.heading} minPresenceAhead={30}>{text}</Text>;
  return (
    <Document title={`${header.name} - Infrastructure and AI Resume`} author={header.name} language="en">
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{header.name}</Text>
        <Text style={s.title}>{header.title}</Text>
        <View style={s.contact}>
          <Text>{header.location}</Text><Text>|</Text><Text>{header.email}</Text>
          {header.links.map((link) => <Link key={link.url} src={link.url} style={s.link}>{link.label}</Link>)}
        </View>
        <View style={s.section}>{heading("Professional Summary")}<Text>{summary}</Text></View>
        <View style={s.section}>
          {heading("Technical Skills")}
          {skills.map((skill) => <Text key={skill.label} style={s.skill}><Text style={s.strong}>{skill.label}: </Text>{skill.text}</Text>)}
        </View>
        <View style={s.section}>
          {heading("Work Experience")}
          {work.map((item) => (
            <View key={`${item.role}-${item.start}`} wrap={false} style={s.item}>
              <View style={s.role}><Text style={s.roleTitle}>{item.role}</Text><Text style={s.date}>{item.start} - {item.end}</Text></View>
              <Text style={s.org}>{item.org}</Text>
              {item.bullets.map((bullet) => <View key={bullet} style={s.bullet}><Text style={s.mark}>•</Text><Text style={s.body}>{bullet}</Text></View>)}
            </View>
          ))}
        </View>
        <View style={s.section}>
          {heading("Infrastructure & AI Projects")}
          {projects.map((project) => (
            <View key={project.title} style={s.item} wrap={false}>
              <Text><Text style={s.strong}>{project.title}: </Text>{project.description}{project.url ? <Link src={project.url} style={s.link}> Project</Link> : null}</Text>
            </View>
          ))}
        </View>
        <View style={s.section}>
          {heading("Education & Training")}
          {education.map((item) => (
            <View key={item.title} style={s.item} wrap={false}>
              <View style={s.role}><Text style={s.roleTitle}>{item.title}</Text><Text style={s.date}>{item.dates}</Text></View>
              <Text style={s.org}>{item.org}</Text>
            </View>
          ))}
        </View>
        <View style={s.section}>{heading("Languages")}<Text>{languages}</Text></View>
      </Page>
    </Document>
  );
}
