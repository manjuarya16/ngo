import { jsPDF } from "jspdf";

const convertNumberToWords = (num: number): string => {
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

export const generateReceiptPdf = (formData: any, receipt?: any) => {
  const getPrimaryDonationSnapshot = () => {
    if (formData.donations && formData.donations.length > 0) {
      return formData.donations[0];
    }
    return formData;
  };

  const donation = getPrimaryDonationSnapshot();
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

  const inKindItems = formData.donation_items || donation.donation_items || [];
  const inKindValue = inKindItems.reduce(
    (sum: number, item: any) => sum + Number(item.estimated_value || 0),
    0,
  );

  const receivedPayments = (formData.payment_transactions || []).filter(
    (p: any) => {
      const status = (p.payment_status || p.status || "").toLowerCase();
      return status !== "processing" && status !== "failed";
    }
  );

  const calculatedPaymentAmount = receivedPayments.reduce(
    (sum: number, pt: any) => sum + Number(pt.amount || 0),
    0
  );

  const amountVal = Number(
    receipt?.amount ?? (calculatedPaymentAmount > 0 ? calculatedPaymentAmount : (donation.amount ?? formData.amount ?? inKindValue ?? 0))
  );
  const currencySymbol = formData.currency || "INR";
  const amountStr = `${currencySymbol} ${amountVal.toLocaleString("en-IN")}`;

  const firstReceived = receivedPayments[0] || {};
  const paymentMode =
    firstReceived.payment_method ||
    firstReceived.payment_mode ||
    donation.payment_mode ||
    donation.payment_method ||
    formData.payment_mode ||
    "-";
  const txnRef =
    firstReceived.transaction_reference ||
    firstReceived.transaction_ref ||
    donation.transaction_ref ||
    formData.transaction_ref ||
    "-";
  const is80g =
    donation.is_80g_applicable || formData.is_80g_applicable || "No";
  const taxRef = formData.tax_exemption_ref || "-";
  const isFcra = donation.is_fcra_donation || formData.is_fcra_donation || "No";
  const purpose =
    donation.purpose || formData.purpose || formData.project_linked || "-";
  const notes = receipt?.notes || donation.notes || formData.notes || "-";
  const dateStr =
    receipt?.receipt_date || new Date().toISOString().slice(0, 10);
  const donationNo = receipt?.donation_no || donation.receipt_no || "-";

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

  // 1. Top Accent Strip
  doc.setFillColor(30, 59, 138); // Navy Blue
  doc.rect(0, 0, 595.28, 12, "F");

  // 2. Header Title & Logo/Org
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

  // 3. Receipt Metadata Rows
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

  // Separator line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1.5);
  doc.line(40, 120, 555, 120);

  // 4. Donor Information Card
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

  // Draw PAN/KYC Badge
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

  // 5. Donation Detail Grid Header
  doc.setFillColor(30, 59, 138);
  doc.rect(40, 240, 515.28, 22, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Description", 52, 254);
  doc.text("Details / Reference", 220, 254);

  // Grid Rows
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
        is80g === "Yes" || is80g === "true" || is80g === true
          ? `Eligible (Section 80G Ref: ${taxRef})`
          : "Not Applicable",
    },
  ];

  const startY2 = 262;
  const rowHeight2 = 22;

  gridRows.forEach((rowObj, index) => {
    const y = startY2 + index * rowHeight2;
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(40, y, 515.28, rowHeight2, "F");
    }
    doc.setDrawColor(241, 245, 249);
    doc.line(40, y + rowHeight2, 555, y + rowHeight2);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(rowObj.label, 52, y + 14);

    doc.setFont("Helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(rowObj.value, 220, y + 14);
  });

  // Outer table border
  const tableHeight = 22 + gridRows.length * rowHeight2;
  const tableBottomY = 240 + tableHeight;
  doc.setDrawColor(226, 232, 240);
  doc.rect(40, 240, 515.28, tableHeight, "S");

  // 6. Amount Highlight Box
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

  // Amount in Words
  const amountInWords = convertNumberToWords(amountVal);
  doc.setFont("Helvetica", "oblique");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Amount in words: ${amountInWords}`, 52, amountY + 44, {
    maxWidth: 400,
  });

  // 7. Declaration Note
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
  if (
    is80g === "Yes" ||
    is80g === "CSR" ||
    is80g === "true" ||
    is80g === true
  ) {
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

  // Notes Section
  if (notes && notes !== "-") {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Remarks: ${notes}`, 40, decY + 75, { maxWidth: 515 });
  }

  // 8. Signatory Area
  const remarksHeight = notes && notes !== "-" ? 25 : 0;
  const sigY = decY + 55 + 20 + remarksHeight;

  // Stamp graphic
  doc.setDrawColor(30, 59, 138);
  doc.setLineWidth(1.5);
  doc.roundedRect(100, sigY - 10, 90, 45, 5, 5, "S");
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(30, 59, 138);
  doc.text("VERIFIED", 145, sigY + 12, { align: "center" });
  doc.text("E-RECEIPT", 145, sigY + 26, { align: "center" });

  // For Org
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

  // 9. Footer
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

  // Save
  doc.save(`${receiptNo}.pdf`);
};
