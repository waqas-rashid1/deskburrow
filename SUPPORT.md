# Getting help

Deskburrow is currently a preview. Start with the [Workbench guide](docs/workbench.md), [compatibility notes](docs/compatibility.md), and [validation record](docs/validation.md).

## Choose the right report

- [Bug report](https://github.com/waqas-rashid1/deskburrow/issues/new?template=bug_report.yml): a reproducible failure in the app.
- [Compatibility report](https://github.com/waqas-rashid1/deskburrow/issues/new?template=compatibility_report.yml): results from a specific provider runtime or operating system, including successful checks.
- [Feature request](https://github.com/waqas-rashid1/deskburrow/issues/new?template=feature_request.yml): a workflow the desktop UI should support.
- [Security report](SECURITY.md#reporting): suspected vulnerabilities or accidental exposure of sensitive data.

Search existing issues before opening a new one. Include the Deskburrow version, operating system and architecture, provider/runtime version, and whether the problem affects Workbench control or observation hooks. Share minimal reproduction steps and sanitized errors. Do not include tokens, endpoint credentials, private prompts, source code, or raw provider transcripts.

## Common distinctions

**No observed activity:** applying a hook is different from receiving an event. Start a new provider session after setup and check whether an actual event arrives. Some runtimes require their own hook trust review.

**An external chat cannot be controlled:** observation hooks do not attach to another application's running chat. Create a controlled chat in Workbench, or resume supported stored context after stopping use in the other client.

**A provider cannot connect:** verify the installed executable and version against the compatibility guide, select the correct executable in the desktop UI, and complete the provider's own sign-in flow. Never paste account credentials into an issue.

**An agent is marked unknown:** lack of new events is not proof that the task finished. Check the source runtime before taking recovery action.

**Closing the window leaves Deskburrow running:** this is tray behavior. Use Quit from the tray or application menu. Quitting while controlled turns are active asks before interrupting them.

Support is provided through the repository as maintainer availability allows; there is no guaranteed response time. Provider account, subscription, and service outages must be handled by the respective provider.
