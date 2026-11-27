// Configuración pública de la aplicación web de Firebase. Completar desde la consola del proyecto.
const firebaseConfig = Object.freeze({});
const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain &&
  firebaseConfig.projectId && firebaseConfig.appId);

async function connectFirebase(onUser) {
  const sdk = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const [{initializeApp}, api] = await Promise.all([
    import(sdk + 'firebase-app.js'), import(sdk + 'firebase-auth.js')
  ]);
  const auth = api.initializeAuth(initializeApp(firebaseConfig), {
    persistence: [api.browserSessionPersistence, api.inMemoryPersistence],
    popupRedirectResolver: api.browserPopupRedirectResolver
  });
  auth.languageCode = 'es';
  api.onAuthStateChanged(auth, user => onUser(user?.emailVerified ? user : null));
  return {
    isEmailLink: () => api.isSignInWithEmailLink(auth,location.href),
    sendLink(address) {
      const url = new URL(location.pathname,location.origin);
      return api.sendSignInLinkToEmail(auth,address,{url:url.href,handleCodeInApp:true});
    },
    verifyLink: address => api.signInWithEmailLink(auth,address,location.href),
    google() {
      const provider = new api.GoogleAuthProvider();
      provider.setCustomParameters({prompt:'select_account'});
      return api.signInWithPopup(auth,provider);
    },
    signOut: () => api.signOut(auth)
  };
}
