import PDFDocument from 'pdfkit';

export const generateReceiptPDF = (res, transaction, fromAccount, toAccount) => {
  const doc = new PDFDocument({ margin: 50 });

  // Pipe to response
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=receipt-${transaction.transactionId}.pdf`);
  doc.pipe(res);

  // Logo/Header
  doc.fillColor('#1E3A5F').fontSize(24).text('Apex Global Bank', { align: 'center' });
  doc.fontSize(10).fillColor('#777').text('Transaction Receipt', { align: 'center' });
  doc.moveDown(2);

  doc.strokeColor('#2E86AB').lineWidth(2).moveTo(50, 100).lineTo(550, 100).stroke();
  doc.moveDown(2);

  // Details
  doc.fillColor('#333').fontSize(12);
  doc.text(`Transaction ID: ${transaction.transactionId}`, { bold: true });
  doc.text(`Date & Time: ${new Date(transaction.createdAt).toLocaleString()}`);
  doc.text(`Type: ${transaction.transactionType}`);
  doc.text(`Amount: INR ${transaction.amount.toFixed(2)}`);
  doc.text(`Status: ${transaction.status}`);
  doc.text(`Description: ${transaction.description || 'N/A'}`);
  doc.moveDown();

  if (fromAccount) {
    doc.text(`Debited Account: ${fromAccount.accountNumber} (${fromAccount.accountType})`);
  }
  if (toAccount) {
    doc.text(`Credited Account: ${toAccount.accountNumber} (${toAccount.accountType})`);
  }

  doc.moveDown(3);
  doc.strokeColor('#eee').lineWidth(1).moveTo(50, 300).lineTo(550, 300).stroke();
  doc.moveDown(1);
  doc.fontSize(9).fillColor('#aaa').text('This is a computer-generated document. No signature required.', { align: 'center' });

  doc.end();
};

export const generateStatementPDF = (res, account, customer, transactions, dateRange) => {
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=statement-${account.accountNumber}.pdf`);
  doc.pipe(res);

  // Header
  doc.fillColor('#1E3A5F').fontSize(24).text('Apex Global Bank', { align: 'center' });
  doc.fontSize(10).fillColor('#777').text(`Account Statement for ${customer.fullName}`, { align: 'center' });
  doc.fontSize(9).text(`Period: ${dateRange.startDate || 'Start'} to ${dateRange.endDate || 'Present'}`, { align: 'center' });
  doc.moveDown(1);

  doc.strokeColor('#2E86AB').lineWidth(2).moveTo(50, 110).lineTo(550, 110).stroke();
  doc.moveDown(2);

  // Account details
  doc.fillColor('#333').fontSize(11);
  doc.text(`Account Number: ${account.accountNumber}`);
  doc.text(`Account Type: ${account.accountType}`);
  doc.text(`Current Balance: INR ${account.balance.toFixed(2)}`);
  doc.text(`Status: ${account.status}`);
  doc.moveDown(2);

  // Table header
  doc.font('Helvetica-Bold').fontSize(10);
  doc.text('Date', 50, 200);
  doc.text('Txn ID', 150, 200);
  doc.text('Type', 280, 200);
  doc.text('Amount', 380, 200);
  doc.text('Balance After', 460, 200);
  doc.moveDown();

  doc.strokeColor('#ddd').lineWidth(1).moveTo(50, 215).lineTo(550, 215).stroke();
  doc.moveDown();

  doc.font('Helvetica').fontSize(9);
  let y = 225;

  transactions.forEach((txn) => {
    // If table exceeds page height, add page
    if (y > 700) {
      doc.addPage();
      y = 50;
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('Date', 50, y);
      doc.text('Txn ID', 150, y);
      doc.text('Type', 280, y);
      doc.text('Amount', 380, y);
      doc.text('Balance After', 460, y);
      y += 15;
      doc.strokeColor('#ddd').lineWidth(1).moveTo(50, y).lineTo(550, y).stroke();
      y += 10;
      doc.font('Helvetica').fontSize(9);
    }

    const dateStr = new Date(txn.createdAt).toLocaleDateString();
    doc.text(dateStr, 50, y);
    doc.text(txn.transactionId, 150, y);
    doc.text(txn.transactionType, 280, y);
    doc.text(`INR ${txn.amount.toFixed(2)}`, 380, y);
    doc.text(txn.balanceAfter !== undefined ? `INR ${txn.balanceAfter.toFixed(2)}` : '-', 460, y);

    y += 20;
  });

  doc.end();
};
