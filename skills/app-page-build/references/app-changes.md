# App changes that are not a page

Each of these is one tool on the application-builder server. Read the app
first, pass the version you read where the tool takes one, and read the result
back. None of them publishes: a published app keeps serving its last published
version until `publish_app` runs again.

## A page from a template

`get_page_template_options` with `interfaceId` lists the templates the
builder's "Add page → Templates" gallery offers this app; `tag` narrows it (a
sign-in template is tagged `login`). Then `create_pages` with
`{name, path, templateId}`. The page is a copy of the template, blocks, page
variables, functions and data sources included, with no link back to it. An id
the gallery does not offer this app refuses the whole call.

## A new template component

`create_template_component` with `name` and `applicationType` (`WEB` or
`MOBILE`) makes the app record and its one template page. Build the template
on page `templateComponentId` with `interfaceId` set to
`templateInterfaceRecordId`, as any page. A template is listed for placing only
once it is published, so publish it with `publish_app` and `appId` set to
`templateInterfaceRecordId` before a page places it. To change a template that
exists, edit its page.

## A module into a global module

`move_module_to_global` with `appId`, `moduleId` and `name` creates the global
module app, carries the module into it and publishes that global app.
`mode: "move"` (the default) takes the module out of this app and rewrites every
page that embeds it to the new ids. `mode: "clone"` copies it and leaves this
app as it was. A move is refused while the app's menu still points at the
module, or when the module is the app's default page: use `clone` then.
`create_global_module` only makes an empty global module.

## An app out of its package

`remove_interface_from_package` with `interfaceId` and `expectedVersion` takes
an app or a global module out of the package it sits in. An app gets the
package's roles, permission groups and settings copied onto it. Run it with
`dryRun: true` first and say what moves.

## An earlier version back

`list_interface_versions` lists the saved versions, and `get_interface_version`
shows what one holds. `restore_interface_version` with `version` and
`expectedDraftVersion` puts the app back to it, or only one page with
`pageId`, with the same ids, so links and menu entries keep working. It is the
only way to bring back a deleted page or data source. A restore overwrites
every edit made since that version and cannot be undone, so it waits for the
person's yes like a delete: run it with `dryRun: true` first, so the question
names what goes. Read the app or page back afterwards: a 200 alone does not
prove the restore happened.

## The app's sign-in providers

`get_app_sign_in_providers` with `interfaceId` lists the SSO providers stored
for this app, each with `id` and `active`. A provider that is off signs nobody
in, so switch it on with `set_app_sign_in_provider` (`appId`,
`identityProviderId`, `active: true`) before a sign-in action names its `id`.
Neither tool creates, edits or deletes a provider, and a provider shared by
every app (a `default` one) is not listed and cannot be switched here: the
person changes it in the app's privacy settings.
