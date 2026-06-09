export const sendSMS = async (phone, message) => {
  // SMS provider simulation
  console.log(`[MOCK SMS DISPATCH]
To: ${phone}
Message: ${message}
=============================================`);
  return { mock: true, success: true };
};
