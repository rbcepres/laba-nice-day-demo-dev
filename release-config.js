/* DEV release-controlled configuration. This is not exposed in application Settings. */
window.LND_RELEASE_CONFIG = Object.freeze({
  candidateId: 'v16.5.13-dev.2.2.25',
  authenticationEnabled: false
});
window.__lndCandidateVersion = window.LND_RELEASE_CONFIG.candidateId;
