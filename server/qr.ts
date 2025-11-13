import QRCode from "qrcode";

export interface EmployeeQRData {
  fullName: string;
  employeeId: string;
  organization: string;
}

export async function generateEmployeeQRCode(
  data: EmployeeQRData,
  width: number = 300
): Promise<string> {
  try {
    const qrData = JSON.stringify({
      fullName: data.fullName,
      employeeId: data.employeeId,
      organization: data.organization,
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: width,
      margin: 1,
    });

    return qrCodeDataUrl;
  } catch (error) {
    console.error("Error generating QR code:", error);
    throw new Error("Failed to generate QR code");
  }
}
