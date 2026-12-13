const VP_OAUTH_CALLBACK_URL = 'https://giancaniimmobiliare2-droid.github.io/vendi-con-giancani-immo/www/oauth-callback.html';
const VP_OAUTH_ALLOWED_ORIGINS = [
  'https://giancaniimmobiliare2-droid.github.io',
  'https://www.immobiliaregiancani.it'
];
let vpOAuthMsgBound = false;

function vpShowSecStatus(msg, isOk) {
  const stEl = document.getElementById('vpSecStatus');
  if (!stEl) return;
  stEl.style.display = 'block';
  stEl.className = isOk ? 'vp-pub-ok' : 'err-box';
  stEl.textContent = msg;
}

async function vpSaveClientSecurity() {
  if (!vpSession || !vpSession.username) {
    vpShowSecStatus('Accedi prima con il tuo account venditore.', false);
    return;
  }
  const email = (document.getElementById('vpSecEmail')?.value || '').trim();
  const curPass = (document.getElementById('vpSecCurPass')?.value || '').trim();
  const newPass = (document.getElementById('vpSecNewPass')?.value || '').trim();
  const newPass2 = (document.getElementById('vpSecNewPass2')?.value || '').trim();

  if (!curPass && !vpSession.sessionToken) {
    vpShowSecStatus('Inserisci la password attuale per confermare la modifica.', false);
    return;
  }
  if (!email && !newPass) {
    vpShowSecStatus('Inserisci una email valida oppure la nuova password.', false);
    return;
  }
  if (newPass && newPass !== newPass2) {
    vpShowSecStatus('Le due nuove password non coincidono.', false);
    return;
  }
  if (newPass && newPass.length < 4) {
    vpShowSecStatus('La nuova password deve avere almeno 4 caratteri.', false);
    return;
  }

  mostraToast('Salvataggio sicurezza account...');
  try {
    const res = await vpPostApi({
      action: 'venditore_cambia_password_cliente',
      username: vpSession.username,
      currentPassword: curPass,
      sessionToken: vpSession.sessionToken || '',
      newPassword: newPass,
      emailCliente: email,
      inviaEmail: true
    });

    if (!res || !res.ok) {
      vpShowSecStatus((res && res.error) || 'Aggiornamento non riuscito.', false);
      return;
    }

    if (newPass) {
      vpSession.password = newPass;
      localStorage.setItem(VP_SESSION_KEY, JSON.stringify({ username: vpSession.username, password: newPass }));
    }
    if (res.emailCliente && vpSession.data && vpSession.data.cliente) {
      vpSession.data.cliente.email = res.emailCliente;
    }
    if (document.getElementById('vpSecCurPass')) document.getElementById('vpSecCurPass').value = '';
    if (document.getElementById('vpSecNewPass')) document.getElementById('vpSecNewPass').value = '';
    if (document.getElementById('vpSecNewPass2')) document.getElementById('vpSecNewPass2').value = '';

    const mailTxt = res.emailInviata ? ' Email di riepilogo inviata!' : '';
    vpShowSecStatus(`✅ Impostazioni salvate! Email: ${res.emailCliente || '-'}.${mailTxt}`, true);
    mostraToast('Credenziali aggiornate!');
  } catch (error) {
    vpShowSecStatus('Errore connessione: ' + error.message, false);
  }
}

async function vpCompleteSocialLogin(provider, accessToken, idToken) {
  const errEl = document.getElementById('vpLoginErr');
  if (errEl) errEl.style.display = 'none';
  mostraToast(`Verifica accesso ${provider}...`);
  try {
    const res = await vpPostApi({
      action: 'venditore_social_login',
      provider,
      accessToken: accessToken || '',
      idToken: idToken || ''
    });
    if (!res || !res.ok) {
      if (errEl) {
        errEl.textContent = (res && res.error) || `Accesso ${provider} non riuscito.`;
        errEl.style.display = 'block';
      }
      return;
    }
    const helpEl = document.getElementById('vpSocialHelp');
    if (helpEl) helpEl.style.display = 'none';
    vpApplySessionUI(res, { username: res.cliente?.username || res.verifiedEmail, password: '' });
    mostraToast(`Accesso ${provider} riuscito!`);
  } catch (e) {
    if (errEl) {
      errEl.textContent = 'Errore verifica social login: ' + e.message;
      errEl.style.display = 'block';
    }
  }
}

function vpBindOAuthMessageListener() {
  if (vpOAuthMsgBound) return;
  vpOAuthMsgBound = true;
  window.addEventListener('message', (event) => {
    const allowed = event.origin === window.location.origin || VP_OAUTH_ALLOWED_ORIGINS.includes(event.origin);
    if (!allowed || !event.data || event.data.type !== 'VP_OAUTH_RESULT') return;
    vpCompleteSocialLogin(event.data.provider, event.data.accessToken, event.data.idToken);
  });
}

function vpCheckOAuthCallbackInUrl() {
  try {
    const hashStr = String(window.location.hash || '').replace(/^#/, '');
    if (!hashStr || hashStr.indexOf('access_token=') === -1 && hashStr.indexOf('id_token=') === -1) return;
    const params = new URLSearchParams(hashStr);
    const accessToken = params.get('access_token') || '';
    const idToken = params.get('id_token') || '';
    const state = params.get('state') || 'facebook';
    const provider = state.indexOf('google') !== -1 ? 'google' : 'facebook';
    if (accessToken || idToken) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      vpCompleteSocialLogin(provider, accessToken, idToken);
    }
  } catch (e) {}
}

async function vpStartSocialLogin(provider) {
  vpBindOAuthMessageListener();
  const helpEl = document.getElementById('vpSocialHelp');
  const errEl = document.getElementById('vpLoginErr');
  if (errEl) errEl.style.display = 'none';
  if (helpEl) helpEl.style.display = 'none';

  mostraToast(`Preparazione login ${provider}...`);
  try {
    const resp = await fetch(`${VP_API_URL}?action=venditore_oauth_config`);
    const cfg = await resp.json();

    if (provider === 'google' && (!cfg || !cfg.googleClientId)) {
      if (helpEl) {
        helpEl.innerHTML =
          '<strong>⚙️ Configurazione Google Login richiesta:</strong><br>' +
          'Imposta la proprietà <code>GOOGLE_WEB_CLIENT_ID</code> in Apps Script e registra il Redirect URI:<br>' +
          `<code>${VP_OAUTH_CALLBACK_URL}</code>`;
        helpEl.style.display = 'block';
      }
      return;
    }

    if (provider === 'facebook' && (!cfg || !cfg.fbAppId)) {
      if (helpEl) {
        helpEl.textContent = 'App ID Facebook non configurato sul server.';
        helpEl.style.display = 'block';
      }
      return;
    }

    const nonce = Math.random().toString(36).slice(2, 12);
    const authUrl = provider === 'google'
      ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(cfg.googleClientId)}&redirect_uri=${encodeURIComponent(VP_OAUTH_CALLBACK_URL)}&response_type=token&scope=${encodeURIComponent('openid email profile')}&state=vp_google_${nonce}&prompt=select_account`
      : `https://www.facebook.com/v21.0/dialog/oauth?client_id=${encodeURIComponent(cfg.fbAppId)}&redirect_uri=${encodeURIComponent(VP_OAUTH_CALLBACK_URL)}&response_type=token&scope=${encodeURIComponent('email,public_profile')}&state=vp_facebook_${nonce}`;

    const popup = window.open(authUrl, 'vp_oauth_popup', 'width=520,height=660');
    if (!popup && helpEl) {
      helpEl.innerHTML = `Popup bloccato: <a href="${authUrl}" target="_blank" rel="noopener">clicca qui per accedere con ${provider}</a>.`;
      helpEl.style.display = 'block';
    }
  } catch (e) {
    if (errEl) {
      errEl.textContent = 'Errore configurazione OAuth: ' + e.message;
      errEl.style.display = 'block';
    }
  }
}
