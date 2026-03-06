export function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10 prose prose-sm">
      <h1>Privacy Policy</h1>
      <p><em>Last updated: March 2026</em></p>

      <h2>What we collect</h2>
      <p>We collect your email address when you sign in, and the feedback items, votes, watches, and comments you create.</p>

      <h2>How we use it</h2>
      <p>Your email is used to send sign-in links and notification emails. We do not sell your data or share it with third parties for advertising.</p>

      <h2>Email notifications</h2>
      <p>We send transactional emails related to your feedback activity. You can unsubscribe at any time via the link in any email or from your profile settings.</p>

      <h2>Your rights</h2>
      <ul>
        <li><strong>Access</strong>: Download all your data from your profile page.</li>
        <li><strong>Erasure</strong>: Delete your account from your profile page. Your email will be anonymized; your votes and comments remain attributed to "Deleted User".</li>
        <li><strong>Portability</strong>: Use the "Download my data" feature.</li>
      </ul>

      <h2>Data retention</h2>
      <p>Sign-in tokens are purged daily after use or expiry. Deleted accounts retain anonymized records only.</p>

      <h2>Security</h2>
      <p>All data is transmitted over HTTPS and encrypted at rest. Sign-in tokens are stored as one-way hashes.</p>

      <h2>Contact</h2>
      <p>For privacy questions, contact the admin via the Feedback Hub.</p>
    </main>
  )
}
