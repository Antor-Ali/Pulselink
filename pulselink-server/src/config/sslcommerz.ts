import { env } from "./index";

export const sslcommerz = {
  storeId: env.sslcommerzStoreId || "",
  storePassword: env.sslcommerzStorePassword || "",
  isLive: env.sslcommerzIsLive === "true",
  gatewayUrl: env.sslcommerzIsLive === "true"
    ? "https://securepay.sslcommerz.com/gwprocess/v3/api.php"
    : "https://sandbox.sslcommerz.com/gwprocess/v3/api.php",
  validationUrl: env.sslcommerzIsLive === "true"
    ? "https://securepay.sslcommerz.com/validator/api/verificationserver.php"
    : "https://sandbox.sslcommerz.com/validator/api/verificationserver.php",
  successUrl: env.sslcommerzSuccessUrl || `${env.betterAuthUrl}/api/fundings/success`,
  failUrl: env.sslcommerzFailUrl || `${env.betterAuthUrl}/api/fundings/fail`,
  cancelUrl: env.sslcommerzCancelUrl || `${env.betterAuthUrl}/api/fundings/cancel`,
  ipnUrl: env.sslcommerzIpnUrl || `${env.betterAuthUrl}/api/fundings/ipn`,
};

export const isSslcommerzConfigured = () =>
  Boolean(sslcommerz.storeId && sslcommerz.storePassword);
