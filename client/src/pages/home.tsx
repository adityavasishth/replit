import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  HelpCircle,
  MessageSquareText,
  Printer,
  QrCode,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { doubtFaqs } from "@/data/doubtFaq";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const qrImageSize = 320;

function getCurrentWebsiteUrl() {
  if (typeof window === "undefined") {
    return "";
  }

  return `${window.location.origin}/`;
}

export default function Home() {
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [doubt, setDoubt] = useState({ name: "", className: "", question: "" });

  useEffect(() => {
    setWebsiteUrl(getCurrentWebsiteUrl());
  }, []);

  const qrCodeUrl = useMemo(() => {
    if (!websiteUrl) {
      return "";
    }

    const encodedWebsiteUrl = encodeURIComponent(websiteUrl);
    return `https://api.qrserver.com/v1/create-qr-code/?size=${qrImageSize}x${qrImageSize}&margin=16&data=${encodedWebsiteUrl}`;
  }, [websiteUrl]);

  const filteredFaqs = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return doubtFaqs;
    }

    return doubtFaqs.filter((faq) =>
      [faq.category, faq.question, faq.answer].some((value) =>
        value.toLowerCase().includes(normalizedSearch),
      ),
    );
  }, [searchTerm]);

  const categories = useMemo(
    () => Array.from(new Set(doubtFaqs.map((faq) => faq.category))),
    [],
  );

  const doubtMailtoLink = useMemo(() => {
    const subject = encodeURIComponent("Student doubt clarification request");
    const body = encodeURIComponent(
      `Name: ${doubt.name || ""}\nClass: ${doubt.className || ""}\n\nDoubt:\n${doubt.question || ""}`,
    );

    return `mailto:teacher@example.com?subject=${subject}&body=${body}`;
  }, [doubt]);

  const copyWebsiteUrl = async () => {
    if (!websiteUrl || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(websiteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-950">
      <section className="relative isolate px-4 py-10 sm:py-14 lg:py-20">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-sky-300/30 blur-3xl" />
          <div className="absolute right-0 top-48 h-80 w-80 rounded-full bg-indigo-300/30 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-4 py-2 text-sm font-semibold text-sky-700 shadow-sm backdrop-blur">
              <Sparkles className="h-4 w-4" />
              Student doubt clarification portal
            </div>

            <div className="space-y-5">
              <h1 className="max-w-3xl text-4xl font-black tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Scan the QR code and get answers instantly.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
                Share one QR code with your class. Students can scan it, search the question bank, read teacher-approved answers, and send remaining doubts for follow-up.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                [QrCode, "Scan", "Open the portal"],
                [Search, "Search", "Find a topic"],
                [MessageSquareText, "Ask", "Submit doubts"],
              ].map(([Icon, title, description]) => (
                <div key={String(title)} className="rounded-2xl border border-white bg-white/80 p-4 shadow-sm backdrop-blur">
                  <Icon className="mb-3 h-6 w-6 text-sky-600" />
                  <p className="font-bold text-slate-900">{String(title)}</p>
                  <p className="text-sm text-slate-500">{String(description)}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="overflow-hidden border-0 bg-white/90 shadow-2xl backdrop-blur">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Printable QR</p>
                    <h2 className="text-2xl font-black text-slate-950">Class access code</h2>
                  </div>
                  <div className="rounded-2xl bg-sky-100 p-3 text-sky-700">
                    <QrCode className="h-7 w-7" />
                  </div>
                </div>

                <div className="rounded-3xl border-2 border-dashed border-sky-200 bg-slate-50 p-4 text-center">
                  {qrCodeUrl ? (
                    <img
                      src={qrCodeUrl}
                      alt="QR code that opens the student doubt clarification website"
                      className="mx-auto aspect-square w-full max-w-[320px] rounded-2xl bg-white p-3 shadow-sm"
                    />
                  ) : (
                    <div className="mx-auto flex aspect-square w-full max-w-[320px] items-center justify-center rounded-2xl bg-white text-slate-400">
                      Preparing QR code...
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3">
                  <Label htmlFor="website-url">Website linked to this QR code</Label>
                  <div className="flex gap-2">
                    <Input id="website-url" value={websiteUrl} readOnly className="bg-white" />
                    <Button type="button" variant="outline" onClick={copyWebsiteUrl} aria-label="Copy website link">
                      {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button asChild className="gap-2" disabled={!qrCodeUrl}>
                      <a href={qrCodeUrl} download="student-doubt-qr-code.png">
                        <Download className="h-4 w-4" /> Download QR
                      </a>
                    </Button>
                    <Button type="button" variant="outline" className="gap-2" onClick={() => window.print()}>
                      <Printer className="h-4 w-4" /> Print handout
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500">
                    After deployment, open the live site once and download this QR code for students.
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-700">
                <GraduationCap className="h-4 w-4" /> Teacher-approved answers
              </div>
              <h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Question bank</h2>
              <p className="mt-3 text-slate-600">
                Replace the sample questions with your own answers, then students will have a simple searchable doubt guide.
              </p>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by topic, question, or keyword..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-14 rounded-2xl border-slate-200 bg-white pl-12 text-base shadow-sm"
              />
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span key={category} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">
                {category}
              </span>
            ))}
          </div>

          <div className="grid gap-4">
            {filteredFaqs.map((faq) => (
              <details key={faq.id} className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-200 hover:shadow-md" open={faq.id === 1}>
                <summary className="flex cursor-pointer list-none items-start gap-4">
                  <div className="mt-1 rounded-2xl bg-sky-100 p-2 text-sky-700">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-sky-600">{faq.category}</p>
                    <h3 className="text-lg font-extrabold text-slate-950">{faq.question}</h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-500 group-open:bg-sky-100 group-open:text-sky-700">
                    Open
                  </span>
                </summary>
                <p className="ml-14 mt-4 max-w-4xl leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}

            {filteredFaqs.length === 0 && (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <BookOpen className="mx-auto mb-3 h-10 w-10 text-slate-400" />
                <h3 className="text-xl font-bold text-slate-900">No matching questions yet</h3>
                <p className="mt-2 text-slate-500">Try another keyword or submit the doubt below.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20">
        <div className="mx-auto grid max-w-7xl gap-6 rounded-[2rem] bg-slate-950 p-6 text-white shadow-2xl sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-4">
            <div className="inline-flex rounded-2xl bg-white/10 p-3 text-sky-200">
              <Send className="h-7 w-7" />
            </div>
            <h2 className="text-3xl font-black">Still confused?</h2>
            <p className="text-slate-300">
              Students can write their remaining doubt here. Update the email address in the code to send it directly to the teacher.
            </p>
          </div>

          <div className="grid gap-4 rounded-3xl bg-white p-5 text-slate-950 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="student-name">Name</Label>
                <Input
                  id="student-name"
                  placeholder="Student name"
                  value={doubt.name}
                  onChange={(event) => setDoubt((current) => ({ ...current, name: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-class">Class / Section</Label>
                <Input
                  id="student-class"
                  placeholder="Example: 8-A"
                  value={doubt.className}
                  onChange={(event) => setDoubt((current) => ({ ...current, className: event.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="student-doubt">Your doubt</Label>
              <Textarea
                id="student-doubt"
                placeholder="Write the topic, question number, and the exact step you did not understand."
                rows={5}
                value={doubt.question}
                onChange={(event) => setDoubt((current) => ({ ...current, question: event.target.value }))}
              />
            </div>
            <Button asChild className="h-12 gap-2 text-base">
              <a href={doubtMailtoLink}>
                <Send className="h-4 w-4" /> Send doubt
              </a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
