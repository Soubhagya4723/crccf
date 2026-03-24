const fs = require("fs");
const PDFDocument = require("pdfkit");

function sectionTitle(doc, title) {
  doc.moveDown(0.7);
  doc.font("Helvetica-Bold").fontSize(12).text(title, { underline: true });
  doc.moveDown(0.3);
}

function writeLabeledText(doc, label, value) {
  if (!value) {
    return;
  }
  doc.font("Helvetica-Bold").fontSize(10).text(`${label}: `, { continued: true });
  doc.font("Helvetica").fontSize(10).text(value);
}

function writeCollection(doc, title, items, renderItem) {
  if (!Array.isArray(items) || items.length === 0) {
    return;
  }
  sectionTitle(doc, title);
  items.forEach((item, index) => {
    renderItem(item, index);
    doc.moveDown(0.3);
  });
}

function generateResumePdf({ resumeId, resume, filePath, password }) {
  return new Promise((resolve, reject) => {
    const options = {
      size: "A4",
      margin: 50,
      info: {
        Title: `Resume ${resumeId}`,
      },
    };

    if (password) {
      options.userPassword = password;
      options.ownerPassword = `${resumeId}-owner`;
      options.permissions = {
        printing: "highResolution",
        modifying: false,
        copying: false,
        annotating: false,
        fillingForms: false,
        contentAccessibility: true,
        documentAssembly: false,
      };
    }

    const doc = new PDFDocument(options);
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    const basics = resume.basics || {};
    doc.font("Helvetica-Bold").fontSize(20).text(basics.fullName || "Candidate Name");
    doc.font("Helvetica").fontSize(12).text(basics.title || "Professional Title");

    const contact = [basics.email, basics.phone, basics.location].filter(Boolean).join(" | ");
    if (contact) {
      doc.fontSize(10).text(contact);
    }
    const links = [basics.linkedin, basics.website].filter(Boolean).join(" | ");
    if (links) {
      doc.fontSize(10).text(links);
    }

    sectionTitle(doc, "Professional Summary");
    doc.font("Helvetica").fontSize(10).text(resume.summary || "N/A", {
      align: "left",
      lineGap: 2,
    });

    if (Array.isArray(resume.skills) && resume.skills.length > 0) {
      sectionTitle(doc, "Skills");
      doc.font("Helvetica").fontSize(10).text(resume.skills.filter(Boolean).join(" | "));
    }

    writeCollection(doc, "Experience", resume.experience || [], (item) => {
      doc.font("Helvetica-Bold").fontSize(10).text(`${item.role || ""} ${item.company ? `- ${item.company}` : ""}`);
      const meta = [item.location, item.startDate, item.endDate].filter(Boolean).join(" | ");
      if (meta) {
        doc.font("Helvetica-Oblique").fontSize(9).text(meta);
      }
      if (item.description) {
        doc.font("Helvetica").fontSize(10).text(item.description, { lineGap: 2 });
      }
    });

    writeCollection(doc, "Projects", resume.projects || [], (item) => {
      doc.font("Helvetica-Bold").fontSize(10).text(item.name || "Project");
      writeLabeledText(doc, "Link", item.link);
      writeLabeledText(doc, "Tech Stack", item.techStack);
      if (item.description) {
        doc.font("Helvetica").fontSize(10).text(item.description, { lineGap: 2 });
      }
    });

    writeCollection(doc, "Education", resume.education || [], (item) => {
      doc.font("Helvetica-Bold").fontSize(10).text(`${item.degree || ""} ${item.institution ? `- ${item.institution}` : ""}`);
      const meta = [item.location, item.startDate, item.endDate].filter(Boolean).join(" | ");
      if (meta) {
        doc.font("Helvetica-Oblique").fontSize(9).text(meta);
      }
      if (item.description) {
        doc.font("Helvetica").fontSize(10).text(item.description, { lineGap: 2 });
      }
    });

    doc.end();

    stream.on("finish", () => resolve(filePath));
    stream.on("error", reject);
    doc.on("error", reject);
  });
}

module.exports = {
  generateResumePdf,
};

