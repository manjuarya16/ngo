import { jsPDF } from "jspdf";
import type { Donation } from "@/interface/donationInterface";
import {
  isPaymentReceived,
  shouldIncludeDonationAmount,
} from "./donationBusinessLogic";

export const downloadTextFile = (
  fileName: string,
  content: string,
  type = "text/plain",
) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const convertNumberToWords = (num: number): string => {
  const units = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  if (num === 0) return "Zero";

  const convert = (n: number): string => {
    if (n < 20) return units[n];
    if (n < 100)
      return (
        tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + units[n % 10] : "")
      );
    if (n < 1000)
      return (
        units[Math.floor(n / 100)] +
        " Hundred" +
        (n % 100 !== 0 ? " and " + convert(n % 100) : "")
      );
    if (n < 100000)
      return (
        convert(Math.floor(n / 1000)) +
        " Thousand" +
        (n % 1000 !== 0 ? " " + convert(n % 1000) : "")
      );
    if (n < 10000000)
      return (
        convert(Math.floor(n / 100000)) +
        " Lakh" +
        (n % 100000 !== 0 ? " " + convert(n % 100000) : "")
      );
    return (
      convert(Math.floor(n / 10000000)) +
      " Crore" +
      (n % 10000000 !== 0 ? " " + convert(n % 10000000) : "")
    );
  };

  const whole = Math.floor(num);
  const fraction = Math.round((num - whole) * 100);

  let word = convert(whole) + " Rupees";
  if (fraction > 0) {
    word += " and " + convert(fraction) + " Paise";
  }
  return word + " Only";
};

export const downloadPdfFile = (
  fileName: string,
  title: string,
  rows: string[],
) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  doc.setFillColor(30, 59, 138);
  doc.rect(0, 0, 595.28, 12, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30, 59, 138);
  doc.text(title, 40, 50);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("Donation Management Receipt and Report", 40, 65);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(40, 80, 555, 80);

  let y = 110;
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  rows.forEach((row) => {
    const parts = row.split(":");
    if (parts.length > 1) {
      const label = parts[0] + ":";
      const val = parts.slice(1).join(":");

      doc.setFont("Helvetica", "bold");
      doc.text(label, 40, y);

      doc.setFont("Helvetica", "normal");
      const labelWidth = doc.getTextWidth(label);
      doc.text(val, 40 + labelWidth + 5, y);
    } else {
      doc.setFont("Helvetica", "normal");
      doc.text(row, 40, y);
    }
    y += 22;

    if (y > 760) {
      doc.addPage();
      y = 50;
    }
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(40, 780, 555, 780);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("Generated from NGO Management System", 40, 795);

  doc.save(fileName);
};

export const exportDonationData = (formData: Donation) => {
  downloadTextFile(
    `${formData.donor_profile?.donor_id || "donor"}-data.json`,
    JSON.stringify(formData, null, 2),
    "application/json",
  );
};

export const getShareDonorProfileSummary = (formData: Donation) =>
  `${formData.donor_name || "Donor"} | ${formData.receipt_no || "No donation no"} | INR ${formData.amount || 0}`;

export const shareDonorProfile = async (formData: Donation) => {
  const text = getShareDonorProfileSummary(formData);

  if (navigator.share) {
    try {
      await navigator.share({
        title: "Donor Profile",
        text,
      });
      return;
    } catch (shareError) {
      // navigator.share failed, fall through to clipboard
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "donor-profile.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const downloadReportPdf = (
  formData: Donation,
  reportName: string,
  getPrimaryDonationSnapshot: () => any,
  getDonationAmount: (donation: any, payment?: any) => number,
  isCsrDonation: (donation: any) => boolean,
) => {
  const isCsrReport = reportName.toLowerCase().includes("csr");
  const donationRows: any[] = formData.donations || [];
  const paymentRows = formData.payment_transactions || [];
  const snapshot = getPrimaryDonationSnapshot();
  const reportDonations = isCsrReport
    ? donationRows.filter((donationItem: any) => isCsrDonation(donationItem))
    : donationRows;
  const reportDonationRows: any[] = reportDonations.length
    ? reportDonations
    : isCsrReport
      ? []
      : [snapshot];

  const eligiblePayments = paymentRows.filter(isPaymentReceived);
  const amountTotal =
    reportDonationRows.reduce((sum: number, donationItem: any) => {
      const paymentRow =
        paymentRows.find(
          (p: any) =>
            String(p?.donation_no || "").trim() ===
            String(donationItem?.donation_number || "").trim(),
        ) ||
        {};
        const payment = isPaymentReceived(paymentRow) ? paymentRow : {};
        const isEligible = shouldIncludeDonationAmount(donationItem, payment);
        return (
          sum + (isEligible ? getDonationAmount(donationItem, payment) : 0)
        );
      },
      0,
    ) ||
    eligiblePayments.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0,
    ) ||
    Number(snapshot.amount || 0);
  const inKindTotal = (formData.donation_items || []).reduce(
    (sum: number, item: any) => sum + Number(item.estimated_value || 0),
    0,
  );
  // Use snapshot for primary fields — it resolves all fallbacks correctly
  const primary = reportDonationRows[0] || snapshot;
  const donationNo =
    primary.donation_number || primary.receipt_no || snapshot.receipt_no || "-";
  const donationDate = primary.donation_date || snapshot.donation_date || "-";
  const category =
    primary.donation_category || snapshot.donation_category || "-";
  const paymentMethod =
    primary.payment_method ||
    primary.payment_mode ||
    snapshot.payment_mode ||
    "-";
  const paymentStatus =
    primary.status || primary.payment_status || snapshot.payment_status || "-";
  const is80g = primary.is_80g_applicable || snapshot.is_80g_applicable || "No";
  const isFcra = primary.is_fcra_donation || snapshot.is_fcra_donation || "No";

  const currency = formData.currency || "INR";
  const donationLines: string[] =
    reportDonationRows.length > 1
      ? [
          "",
          "--- Donation Details ---",
          ...reportDonationRows.map((d: any, i: number) => {
            const isInKindRow = String(d.donation_category || "")
              .toLowerCase()
              .includes("kind");
            const pmt =
              paymentRows.find(
                (paymentRow: any) =>
                  String(paymentRow?.donation_no || "").trim() ===
                  String(d?.donation_number || "").trim(),
              ) ||
              {};
            const payment = isPaymentReceived(pmt) ? pmt : {};
            const amt = isInKindRow
              ? inKindTotal
              : shouldIncludeDonationAmount(d, payment)
                ? getDonationAmount(d, payment)
                : 0;
            const amtStr = isInKindRow
              ? `Est. Value: ${currency} ${Number(amt).toLocaleString("en-IN")}`
              : `Amount: ${currency} ${Number(amt).toLocaleString("en-IN")}`;
            return `  ${i + 1}. Donation No: ${d.donation_number || d.receipt_no || "-"} | Date: ${d.donation_date || "-"} | ${amtStr} | Method: ${isInKindRow ? "In-Kind" : d.payment_method || pmt.payment_method || "-"} | Status: ${d.status || pmt.payment_status || "-"} | Purpose: ${d.purpose || "-"}`;
          }),
          "--- End of Donation Details ---",
          "",
        ]
      : [];

  downloadPdfFile(
    `${reportName.toLowerCase().replace(/\s+/g, "-")}.pdf`,
    reportName,
    [
      `Donor: ${formData.donor_name || "-"}`,
      `Total Donations: ${reportDonationRows.length}`,
      `Donation No: ${donationNo}`,
      `Donation Date: ${donationDate}`,
      `Category: ${category}`,
      `Total Amount: ${currency} ${Number(amountTotal || 0).toLocaleString("en-IN")}`,
      `Payment Method: ${paymentMethod}`,
      `Payment Status: ${paymentStatus}`,
      `CSR Donations Included: ${reportDonationRows.length}`,
      `80G Applicable: ${is80g}`,
      `FCRA Donation: ${isFcra}`,
      ...donationLines,
      `In-Kind Items: ${(formData.donation_items || []).length}`,
      `In-Kind Value: ${currency} ${Number(inKindTotal || 0).toLocaleString("en-IN")}`,
      ...(formData.donation_items || []).map(
        (item: any) =>
          `Item: ${item.item_name || "-"} | Qty: ${item.quantity || 0} ${item.unit || ""} | Value: ${currency} ${Number(item.estimated_value || 0).toLocaleString("en-IN")}`,
      ),
      `Receipts: ${(formData.receipts || []).length}`,
      ...(isCsrReport && reportDonationRows.length === 0
        ? ["No CSR-marked donations found. Non-CSR donations are excluded."]
        : []),
    ],
  );
};

export const generateReceiptPdfDoc = (
  formData: Donation,
  receipt: any,
  getPrimaryDonationSnapshot: () => any,
  convertNumberToWordsFn: (num: number) => string,
) => {
  const donation = getPrimaryDonationSnapshot();
  const payments = formData.payment_transactions || [];
  const donations = formData.donations || [];
  const receivedPayments = payments.filter(isPaymentReceived);
  const receiptNo =
    receipt?.receipt_number || `RCPT-${Date.now().toString().slice(-6)}`;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const donorName = formData.donor_name || "-";
  const organization = formData.organization || "NGO Management System";
  const donationCategory = donation.donation_category || "-";
  const inKindItems = formData.donation_items || [];
  const inKindValue = inKindItems.reduce(
    (sum: number, item: any) => sum + Number(item.estimated_value || 0),
    0,
  );
  // Total across only received payments for multi-donation receipts
  const totalPaymentsAmount = receivedPayments.reduce(
    (sum: number, p: any) => sum + Number(p.amount || 0),
    0,
  );
  const hasMonetaryPayments = donations.some(
    (d: any) =>
      !String(d.donation_category || "")
        .toLowerCase()
        .includes("kind"),
  ) || payments.length > 0;
  const amountVal = hasMonetaryPayments
    ? totalPaymentsAmount
    : Number(receipt?.amount || inKindValue || donation.amount || 0);
  const isMultiple = donations.length > 1 || payments.length > 1;
  const currencySymbol = formData.currency || "INR";
  const amountStr = `${currencySymbol} ${amountVal.toLocaleString("en-IN")}`;
  const paymentMode = isMultiple ? "Multiple" : donation.payment_mode || "-";
  const txnRef = isMultiple ? "Multiple" : donation.transaction_ref || "-";
  const is80g = donation.is_80g_applicable || "No";
  const taxRef = formData.tax_exemption_ref || "-";
  const isFcra = donation.is_fcra_donation || "No";
  const purpose = donation.purpose || formData.project_linked || "-";
  const notes = receipt?.notes || donation.notes || "-";
  const dateStr =
    receipt?.receipt_date || new Date().toISOString().slice(0, 10);
  const donationNo = isMultiple
    ? `${donations.length || payments.length} donations`
    : receipt?.donation_no || donation.receipt_no || "-";

  const contact = formData.contact_kyc || {};
  const email = contact.email || "-";
  const mobile = contact.mobile || "-";
  const address = contact.address || "";
  const city = contact.city || "";
  const state = contact.state || "";
  const country = contact.country || "";
  const pincode = contact.pincode || "";
  const panNumber = contact.pan_number || "-";

  const fullAddress = [address, city, state, country, pincode]
    .filter((part) => part && part.trim() !== "")
    .join(", ");

  doc.setFillColor(30, 59, 138);
  doc.rect(0, 0, 595.28, 12, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(30, 59, 138);
  doc.text(organization, 40, 55);

  doc.setFont("Helvetica", "oblique");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("Official Donation Receipt & Compliance Certificate", 40, 70);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text("DONATION RECEIPT", 555, 55, { align: "right" });

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Receipt No:`, 380, 75);
  doc.setFont("Helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(receiptNo, 460, 75);

  doc.setFont("Helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text(`Date:`, 380, 90);
  doc.setFont("Helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(dateStr, 460, 90);

  doc.setFont("Helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text(`Donation Ref:`, 380, 105);
  doc.setFont("Helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(donationNo, 460, 105);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1.5);
  doc.line(40, 120, 555, 120);

  doc.setFillColor(248, 250, 252);
  doc.rect(40, 135, 515.28, 85, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.rect(40, 135, 515.28, 85, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 59, 138);
  doc.text("DONOR INFORMATION", 52, 150);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(donorName, 52, 168);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  if (fullAddress) {
    doc.text(fullAddress, 52, 182, { maxWidth: 300 });
  } else {
    doc.text("No address details available", 52, 182);
  }

  doc.text(`Email: ${email}  |  Mobile: ${mobile}`, 52, 206);

  doc.setFillColor(239, 246, 255);
  doc.roundedRect(380, 148, 160, 58, 4, 4, "F");
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(380, 148, 160, 58, 4, 4, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(30, 59, 138);
  doc.text("COMPLIANCE & TAX REF", 390, 162);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`PAN/Tax ID: ${panNumber}`, 390, 178);
  doc.text(`FCRA Reg: ${isFcra === "Yes" ? "Applicable" : "No"}`, 390, 192);

  doc.setFillColor(30, 59, 138);
  doc.rect(40, 240, 515.28, 22, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Description", 52, 254);
  doc.text("Details / Reference", 220, 254);

  const gridRows = [
    { label: "Donation Category", value: donationCategory },
    { label: "Purpose & Project Fund", value: purpose },
    { label: "Payment Mode", value: paymentMode },
    { label: "Transaction / UTR Ref", value: txnRef },
    {
      label: "In-Kind Items",
      value: inKindItems.length
        ? inKindItems
            .map(
              (item: any) =>
                `${item.item_name || "-"} (${item.quantity || 0} ${item.unit || ""})`,
            )
            .join(", ")
        : "-",
    },
    {
      label: "80G Exemption Status",
      value:
        is80g === "Yes"
          ? `Eligible (Section 80G Ref: ${taxRef})`
          : "Not Applicable",
    },
  ];

  // Build per-donation breakdown rows for multi-donation receipts
  // For in-kind donations (no payment row), show estimated value from donation_items
  const monetaryDonations = donations.filter(
    (d: any) =>
      !String(d.donation_category || "")
        .toLowerCase()
        .includes("kind"),
  );
  const eligibleMonetaryDonations = monetaryDonations.filter(
    (d: any, i: number) => {
      const pmt =
        payments.find(
          (paymentRow: any) =>
            String(paymentRow?.donation_no || "").trim() ===
            String(d?.donation_number || "").trim(),
        ) ||
        {};
      return shouldIncludeDonationAmount(d, pmt);
    },
  );
  const inKindDonations = donations.filter((d: any) =>
    String(d.donation_category || "")
      .toLowerCase()
      .includes("kind"),
  );

  const multiDonationRows: { label: string; value: string }[] = isMultiple
    ? [
        ...eligibleMonetaryDonations.map((d: any, i: number) => {
          const pmt =
            payments.find(
              (paymentRow: any) =>
                String(paymentRow?.donation_no || "").trim() ===
                String(d?.donation_number || "").trim(),
            ) ||
            {};
          const amt = Number(d.amount || pmt.amount || 0);
          return {
            label: `Monetary Donation ${i + 1}`,
            value: `No: ${d.donation_number || pmt.donation_no || "-"} | Date: ${d.donation_date || pmt.transaction_date || "-"} | ${currencySymbol} ${amt.toLocaleString("en-IN")} | ${d.payment_method || pmt.payment_method || "-"} | ${d.status || pmt.payment_status || "-"}`,
          };
        }),
        ...inKindDonations.map((d: any, i: number) => ({
          label: `In-Kind Donation ${i + 1}`,
          value: `No: ${d.donation_number || "-"} | Date: ${d.donation_date || "-"} | Category: ${d.donation_category || "-"} | Est. Value: ${currencySymbol} ${inKindValue.toLocaleString("en-IN")}`,
        })),
      ]
    : [];

  const allGridRows = [...gridRows, ...multiDonationRows];

  const startY2 = 262;
  const rowHeight2 = 22;
  const valueMaxWidth = 320;

  // Pre-calculate row heights (In-Kind Items may need extra height for wrapping)
  const rowHeights = allGridRows.map((rowObj) => {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(rowObj.value, valueMaxWidth);
    return Math.max(rowHeight2, lines.length * 13 + 9);
  });

  let currentY = startY2;
  allGridRows.forEach((rowObj, index) => {
    const rh = rowHeights[index];
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(40, currentY, 515.28, rh, "F");
    }
    doc.setDrawColor(241, 245, 249);
    doc.line(40, currentY + rh, 555, currentY + rh);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(rowObj.label, 52, currentY + 14);

    doc.setFont("Helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(rowObj.value, valueMaxWidth);
    doc.text(lines, 220, currentY + 14);

    currentY += rh;
  });

  const tableHeight = 22 + rowHeights.reduce((a, b) => a + b, 0);
  doc.setDrawColor(226, 232, 240);
  doc.rect(40, 240, 515.28, tableHeight, "S");

  const tableBottomY = startY2 + rowHeights.reduce((a, b) => a + b, 0);
  const amountY = tableBottomY + 15;
  doc.setFillColor(239, 246, 255);
  doc.rect(40, amountY, 515.28, 60, "F");
  doc.setDrawColor(191, 219, 254);
  doc.rect(40, amountY, 515.28, 60, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 59, 138);
  doc.text("TOTAL AMOUNT RECEIVED", 52, amountY + 22);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30, 59, 138);
  doc.text(amountStr, 540, amountY + 36, { align: "right" });

  const amountInWords = convertNumberToWordsFn(amountVal);
  doc.setFont("Helvetica", "oblique");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Amount in words: ${amountInWords}`, 52, amountY + 44, {
    maxWidth: 400,
  });

  const decY = amountY + 75;
  doc.setFillColor(254, 252, 232);
  doc.rect(40, decY, 515.28, 55, "F");
  doc.setDrawColor(254, 240, 138);
  doc.rect(40, decY, 515.28, 55, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(133, 77, 14);
  doc.text("Declaration & Compliance Notice", 52, decY + 18);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(113, 63, 18);
  if (is80g === "Yes" || is80g === "CSR") {
    doc.text(
      `This donation is eligible for tax exemption under Section 80G of the Income Tax Act, 1961. Please refer to Section 80G registration ref: ${taxRef || "available in donor profile"}.`,
      52,
      decY + 33,
      { maxWidth: 490 },
    );
  } else {
    doc.text(
      "This is an official receipt confirming receipt of the contribution mentioned above. We certify that the funds will be utilized solely for the charitable objectives of the organization.",
      52,
      decY + 33,
      { maxWidth: 490 },
    );
  }

  if (notes && notes !== "-") {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Remarks: ${notes}`, 40, decY + 75, { maxWidth: 515 });
  }

  const remarksHeight = notes && notes !== "-" ? 25 : 0;
  const sigY = decY + 55 + 20 + remarksHeight;

  doc.setDrawColor(30, 59, 138);
  doc.setLineWidth(1.5);
  doc.roundedRect(100, sigY - 10, 90, 45, 5, 5, "S");
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(30, 59, 138);
  doc.text("VERIFIED", 145, sigY + 12, { align: "center" });
  doc.text("E-RECEIPT", 145, sigY + 26, { align: "center" });

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`For ${organization}`, 400, sigY);

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.75);
  doc.line(400, sigY + 50, 530, sigY + 50);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Authorized Signatory", 400, sigY + 62);

  const footerY = 740;
  doc.setDrawColor(226, 232, 240);
  doc.line(40, footerY, 555, footerY);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 59, 138);
  doc.text(
    "Thank you for your generous support and cooperation!",
    297.64,
    footerY + 20,
    { align: "center" },
  );

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "This is a system-generated electronic receipt. No physical signature is required to validate this document.",
    297.64,
    footerY + 35,
    { align: "center" },
  );

  return { doc, receiptNo };
};

export const downloadReceiptPdf = (
  formData: Donation,
  receipt: any,
  getPrimaryDonationSnapshot: () => any,
  convertNumberToWordsFn: (num: number) => string,
) => {
  const { doc, receiptNo } = generateReceiptPdfDoc(
    formData,
    receipt,
    getPrimaryDonationSnapshot,
    convertNumberToWordsFn,
  );
  doc.save(`${receiptNo}.pdf`);
};

export const generateReceiptPdfBase64 = (
  formData: Donation,
  receipt: any,
  getPrimaryDonationSnapshot: () => any,
  convertNumberToWordsFn: (num: number) => string,
) => {
  const { doc } = generateReceiptPdfDoc(
    formData,
    receipt,
    getPrimaryDonationSnapshot,
    convertNumberToWordsFn,
  );
  return doc.output("datauristring");
};
