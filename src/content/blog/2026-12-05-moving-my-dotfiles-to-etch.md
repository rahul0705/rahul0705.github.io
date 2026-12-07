---
title: 'Moving from Dotbot to Etch: Cross-Platform Dotfiles and Developer Setup'
draft: true
description: Use Etch to declare your developer setup and preview changes on macOS, Linux, and native Windows.
tableOfContents: false
section: Projects
tags:
  - software
  - development
  - dotfiles
  - etch
  - dotbot
coverImage: ../../assets/covers/git.jpg
coverImageAlt: Close-up of syntax-highlighted Python code on a dark screen
---

I moved my developer setup from Dotbot, a YAML-driven dotfiles installer, to
[Etch](https://www.rm-industries.com/etch/), a tool I'm building to preview and apply local setup changes.
I wanted one Git repo to describe links, packages, and editor settings in reusable modules. Etch runs on
macOS, Linux, and native Windows using only the Python 3.9+ standard library.

The immediate trigger was `dotbot-vscode`, the plugin I used to install my VS Code extensions, disappearing from its
original home. When I started building Etch in September 2026, I still remembered wrestling with YAML indentation and
quoting around home-directory paths.

Etch's `module.conf` files contain Python literals. Braces and brackets show the structure, and the format supports
comments and trailing commas. Etch uses `ast.literal_eval` from the standard library to read the declarations as data
without executing them as Python code.

## Try the plan first

On macOS or Linux, clone Etch and run the built-in example with a temporary home directory. The `developer` profile
selects a named group of modules. This example selects Git and the Etch launcher.

```sh
git clone https://github.com/rm-industries/etch.git
cd etch
demo_home=$(mktemp -d)
HOME="$demo_home" ./etch plan --repo examples/minimal --profile developer --verbose
```

Here's an excerpt from a fresh Linux clone of Etch. I've shortened the temporary path to `<demo-home>`.

```text
Inspection only: no actions applied.
…
  etch:action[1]: SKIP — Needs OS windows
  etch:action[2]: SKIP — Needs OS windows
…
  CHANGE — Link: <demo-home>/.gitconfig [git:action[0]]
…
  CHANGE — Link: <demo-home>/.local/bin/etch [etch:action[0]]
…
Plan summary: 2 changes.
```

The summary counts the two proposed links. The Windows-only actions appear separately as skips in the detailed plan.

To see what happens on a machine with an existing Git config, create a regular file in the temporary home and rerun
the plan.

```sh
touch "$demo_home/.gitconfig"
HOME="$demo_home" ./etch plan --repo examples/minimal --profile developer --verbose
```

The plan exits with status 1 and leaves the file in place.

```text
  ERROR — git:action[0]: action provider 'link' from Etch core: inspect failed: refusing to replace file or directory: <demo-home>/.gitconfig
Plan summary: 1 change, 1 error.
```

In the same clone, I ran the example with a new temporary home, applied it, and planned again.

```sh
clean_home=$(mktemp -d)
HOME="$clean_home" ./etch apply --repo examples/minimal --profile developer
HOME="$clean_home" ./etch plan --repo examples/minimal --profile developer --verbose
```

```text
  CHANGED — Linked: <clean-home>/.gitconfig
  CHANGED — Linked: <clean-home>/.local/bin/etch
Apply complete: 2 changed, 2 skipped
…
Plan summary: 2 skipped.
```

The apply skipped the two Windows-only launcher actions. In the second plan, the two skips are the Git config and
launcher links, which were already in place.

## I started with Git

Git was the smallest useful piece of my setup to move. I kept my config, global ignore file, and commit message
template and declared where each one should go. Here's the module from my dotfiles.

```python
{
  'schema_version': 1,
  'name': 'git',
  'actions': [
    {
      'link': {
        '~/.gitconfig': 'files/gitconfig',
        '~/.gitignore_global': 'files/gitignore_global',
        '~/.gitmessage': 'files/gitmessage',
      },
    },
  ],
}
```

An action declares what should happen, and a provider implements it. Here, the `link` action maps three destinations
to files in the module.

## Then I came back to VS Code

My VS Code module uses the same `module.conf` format. It links one copy of my settings and keybindings into the
right location for each OS. On macOS, it also declares the Homebrew cask. On macOS and Linux, when the `code` command is
available, the VS Code plugin checks which extensions are present and installs the missing ones.
[My VS Code module](https://github.com/rahul0705/dotfiles/blob/main/modules/vscode/module.conf)

## Why native Windows and the standard library mattered

On Windows, Etch runs natively from PowerShell or Command Prompt without WSL. Choose **Use this template** in the
[Etch template repo](https://github.com/rm-industries/etch-template) to create your own configuration repository.
Then clone it with the pinned Etch submodule and preview the developer profile.

```powershell
git clone --recurse-submodules https://github.com/YOU/YOUR-DOTFILES.git
cd YOUR-DOTFILES
.\etch.cmd plan --profile developer
```

Before running `.\etch.cmd apply --profile developer`, enable Windows Developer Mode or use an account with permission
to create symbolic links. Before it runs Etch, the launcher tries creating temporary file and directory symlinks.

With an approved Python interpreter and a copy of the source, the core needs no `pip install` step or PyPI access.
That matters where installing software or reaching a package registry requires approval. Individual actions still need
the tools, permissions, and network access they use.
[Windows setup guide](https://www.rm-industries.com/etch/docs/windows/)

## Where Etch fits

I'd pick Etch when I want links, packages, and editor setup in one repo, with a standard-library-only core that runs
on macOS, Linux, and native Windows.

- **GNU Stow** is a straightforward fit if your setup is a directory tree you want symlinked into your home directory.
  **yadm** makes sense if you want to track files in place with Git and select variants by machine.
  [GNU Stow](https://www.gnu.org/software/stow/) · [yadm](https://yadm.io/)
- **chezmoi** also runs on Windows and offers features such as templates, secret-manager integrations, `diff`, and
  `apply --dry-run`. I'd reach for it when those features are central to how I manage my dotfiles.
  [chezmoi](https://www.chezmoi.io/)
- **Nix Home Manager** is a fit if you already use Nix and want your user packages and configuration in that ecosystem.
  **Ansible** is a fit for managing multiple machines from a control node, including Windows targets.
  [Home Manager](https://nix-community.github.io/home-manager/) ·
  [Ansible Windows guide](https://docs.ansible.com/projects/ansible/latest/os_guide/intro_windows.html)

## Status and how to help

Etch is pre-1.0 and MIT licensed. The core has CI coverage on Ubuntu, macOS, and Windows. My dotfiles migration CI
checked a first apply and a second apply with no changes on Ubuntu and macOS.

### Known limits

- The plugin and provider APIs can change before 1.0.
- Windows link actions require permission to create symlinks. My Windows VS Code module skips extension installation.
- A plan can defer steps until their prerequisites run.
- If an action fails during apply, dependent work is blocked and independent modules can continue. Completed changes
  stay in place. Etch has no automatic rollback.

[Etch CI](https://github.com/rm-industries/etch/blob/main/.github/workflows/project.yml) ·
[Planning docs](https://www.rm-industries.com/etch/docs/planning/) ·
[Apply failure behavior](https://www.rm-industries.com/etch/docs/applying/)

Create your own repo from the [Etch template](https://github.com/rm-industries/etch-template), then try planning one
module from your setup. If you hit a conflict or the plan leaves
you guessing, open an issue with your OS, the command you ran, and a redacted excerpt of the output.
[Getting started](https://www.rm-industries.com/etch/docs/getting-started/) ·
[Open an Etch issue](https://github.com/rm-industries/etch/issues/new)

### Migration references

- [My dotfiles](https://github.com/rahul0705/dotfiles) and [the first Git module](https://github.com/rahul0705/dotfiles/pull/83)
- [Dotbot switch-over notes](https://github.com/rahul0705/dotfiles/pull/108) and [migration PR](https://github.com/rahul0705/dotfiles/pull/117)
- [Migration CI run](https://github.com/rahul0705/dotfiles/actions/runs/36505610544)
