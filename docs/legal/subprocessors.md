# Sub-processors of the hosted EMA Survey Studio service

Template list for the hosted service; check each entry against the
installation and the providers' current terms before using it.

| Sub-processor | What it does | Data | Location | Transfer basis |
|---|---|---|---|---|
| Supabase, Inc. | Database, sign-in, scheduled jobs, notification function | All study data | EU region chosen for the project (e.g. Frankfurt or Stockholm) | Data stays in the EU region; the provider's DPA with standard contractual clauses covers support access |
| Netlify, Inc. | Serves the participant app and the dashboard (static files) | Visitors' IP addresses and request logs; no study data | Global content delivery network | The provider's DPA with standard contractual clauses / EU–US Data Privacy Framework |
| Apple, Google, Mozilla (web push services of the participant's own device and browser) | Deliver reminder notifications | A device push address and the reminder text ("New survey"), the same for every questionnaire; no answers | Provider's infrastructure | Chosen by the participant's own device; reminder texts carry no personal data |

Native app versions, if added, also use Expo (push delivery) on the same
terms as the push services above.

Payments for the hosted service go through Stripe (Stripe Payments Europe,
Ltd.). Stripe receives the paying customer's billing details and an account
id, never study data, so it is not a sub-processor of study data: the service
provider is the controller of billing data and names Stripe in its own privacy
policy.
