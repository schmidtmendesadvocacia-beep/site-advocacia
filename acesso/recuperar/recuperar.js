"use strict";
const cfg = window.ACCESS_CONFIG;
const redirect = "https://schmidtmendes.adv.br/acesso/recuperar/";
const requestForm = document.getElementById("request");
const resetForm = document.getElementById("reset");
const status = document.getElementById("status");
const params = new URLSearchParams(location.hash.slice(1));
let token = params.get("type") === "recovery" ? params.get("access_token") : null;
history.replaceState(null, "", location.pathname);
if (token && !/^[\w.-]+$/.test(token)) token = null;
if (params.has("error")) status.textContent = "O link é inválido ou expirou. Solicite outro.";
requestForm.hidden = Boolean(token);
resetForm.hidden = !token;
requestForm.querySelector("button").disabled = cfg?.enabled !== true;

function auth(path, method, body, session) {
  const headers = { apikey: cfg.publishableKey, "Content-Type": "application/json" };
  if (session) headers.Authorization = "Bearer " + session;
  return fetch(cfg.url + "/auth/v1" + path, {
    method, headers, body: JSON.stringify(body), credentials: "omit",
    cache: "no-store", redirect: "error", referrerPolicy: "no-referrer"
  });
}

requestForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = requestForm.querySelector("button");
  if (button.disabled) return;
  const email = new FormData(requestForm).get("email").trim();
  button.disabled = true;
  try {
    const result = await auth("/recover?redirect_to=" + encodeURIComponent(redirect), "POST", { email });
    status.textContent = result.ok || result.status === 429
      ? "Se o e-mail estiver cadastrado, você receberá um link. Confira também a caixa de spam."
      : "Não foi possível solicitar a recuperação agora. Tente novamente mais tarde.";
  } catch {
    status.textContent = "Não foi possível conectar ao portal. Tente novamente.";
  } finally {
    button.disabled = false;
  }
});

resetForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = resetForm.querySelector("button");
  if (!token || button.disabled) return;
  const data = new FormData(resetForm);
  const password = data.get("password");
  if (password !== data.get("confirmation") || password.length < 16 || password.length > 128 ||
      !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!-\/:-@[-\x60{-~]/.test(password)) {
    status.textContent = "Confira se as senhas são iguais e atendem aos requisitos.";
    return;
  }
  button.disabled = true;
  try {
    const result = await auth("/user", "PUT", { password }, token);
    if (result.status === 401 || result.status === 403) {
      token = null;
      resetForm.reset();
      resetForm.hidden = true;
      requestForm.hidden = false;
      status.textContent = "Não foi possível validar este link. Solicite outro ou fale com o escritório.";
      return;
    }
    if (!result.ok) {
      status.textContent = "A senha não foi aceita. Confira os requisitos ou tente uma senha diferente.";
      return;
    }
    const session = token;
    token = null;
    resetForm.reset();
    resetForm.hidden = true;
    status.textContent = "Senha atualizada. Volte ao portal para entrar com sua nova senha e o código do autenticador.";
    await auth("/logout?scope=local", "POST", undefined, session).catch(() => {});
  } catch {
    status.textContent = "Não foi possível conectar ao portal. Tente novamente.";
  } finally {
    button.disabled = false;
  }
});
