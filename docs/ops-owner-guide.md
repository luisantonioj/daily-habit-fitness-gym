# Daily Habit owner guide

Open `/ops` and sign in with the email and password provided by the developer. Use **Forgot your password?** if needed; it only sends email once `RESEND_API_KEY` and `EMAIL_FROM` are set. Without email, the developer can set a new `OWNER_PROVISION_PASSWORD` (12+ characters) in `.env.local` and run `npm run ops:reset-owner-password`, which also signs out existing sessions. No one can create an account from the sign-in screen.

The overview shows how many inquiries are new. Choose a section in the navigation to edit it. Change fields or upload media, then select **Save changes**. When website publishing is enabled, the confirmation means the changes are live on the website. If publishing is disabled, the dashboard says so; saved edits will appear after the developer completes setup and enables publishing. If a save fails, the edits stay in the form so you can retry.

Use the up and down arrows to reorder coaches and community photos. Use the visibility checkbox to hide an item without deleting it. Delete asks for confirmation. Community photos appear in the photo gallery and can be opened at their original size.

For the hero, upload a desktop video and, optionally, a separate mobile video. The site switches at 640 pixels wide; if the mobile video is empty, it uses the desktop video. Add a poster image for reduced-motion visitors and as a fallback if playback is unavailable. The hero intentionally has no overlaid heading or playback controls. For best results, use a short clip with approved gym imagery. The upload limit is 100 MB and 60 seconds for video, and 10 MB per image.

In **Pricing & Offerings**, enter a price amount when confirmed or keep the amount empty and use a clear price label such as “Contact us”. Review included features, exclusions, and the pricing note before saving. In **Website Settings**, keep contact details, hours, address, nearby landmarks, directions, Facebook/Instagram links, gym photos, and answers current.

In **Inquiries**, search by name, email, phone, goal, or message. Open **Details** to read the message, update follow-up status, and write private notes. Those two fields are saved back to Google Sheets. Use **Open Google Sheets** for the full record and existing staff workflow.

Contact the developer if `/ops` reports incomplete or invalid website content, photo/video processing fails repeatedly, or the wrong website details appear. Setup and provider errors are shown separately; inquiries remain accessible when a website section needs repair. Do not send inquiry details over an unapproved channel.
