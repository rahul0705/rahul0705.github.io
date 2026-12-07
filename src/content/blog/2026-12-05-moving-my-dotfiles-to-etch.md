---
title: Why I Built Etch for My Developer Setup
draft: true
description: Why I built Etch to manage my developer setup across macOS, Linux, and native Windows with stock Python.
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

I built [Etch](https://www.rm-industries.com/etch/) because I wanted one Git repo to describe how I set up a
development machine. For me, that means linking dotfiles, installing packages, and configuring editors. I wanted to
review those changes before applying them and run the same tool on macOS, Linux, and native Windows.

The immediate trigger was `dotbot-vscode`, the plugin I used to install VS Code extensions, disappearing from its
original home. I mirrored it under my personal account, but the experience made me reconsider how much of my setup
depended on separate pieces I had to keep working together.

## What I wanted to keep together

Dotbot had been useful for putting files in the right place. My VS Code setup was a good example of the larger job I
wanted Etch to handle. I wanted to keep my settings, keybindings, and extension list together, even though the paths
and available tools differ by OS. In Etch, I can group that work into one module and let it select the steps that apply
to the current machine.

[My dotfiles](https://github.com/rahul0705/dotfiles) show what that looks like in practice. The
[Git module](https://github.com/rahul0705/dotfiles/blob/main/modules/git/module.conf) is a short map of files to link.
The [VS Code module](https://github.com/rahul0705/dotfiles/blob/main/modules/vscode/module.conf) links the same settings
and keybindings to different paths on macOS, Linux, and Windows. It also declares the Homebrew cask on macOS and
installs missing extensions on macOS and Linux when `code` is available.

I moved the Git module first and kept the files I'd already been using. During the switch, the plan could show that
a link would change or flag a regular file in its way. Here's the conflict line from a Linux run with an existing Git
config in a temporary home directory. I'd rather see that before setup starts changing files.
[How Etch plans changes](https://www.rm-industries.com/etch/docs/planning/)

```text
  ERROR — git:action[0]: action provider 'link' from Etch core: inspect failed: refusing to replace file or directory: <demo-home>/.gitconfig
```

## The constraints I chose

**Keep Python 3.9 as the floor.** On a managed machine, the practical question is which interpreter I'm allowed to
use. I wanted Etch to fit the Python already approved there. Keeping 3.9 compatible is a decision about what Etch can
run on. For a fresh setup, I'd use a maintained Python release.

**Keep the core in the standard library.** With Python and a copy of the source, Etch can start without a virtual
environment, a `pip install` step, or PyPI access. That removes a package-install step from the bootstrap on a
restricted machine. Actions still need their own tools and permissions. A Homebrew action needs Homebrew, and an
installer may need network access. [Etch compatibility policy](https://www.rm-industries.com/etch/docs/compatibility/)

**Run on native Windows.** I wanted to configure the Windows environment from PowerShell or Command Prompt without
requiring WSL. That meant accounting for Windows paths and checking whether the session can create symlinks before
applying changes. My own modules still vary by platform, as the VS Code extension step shows.
[Windows support](https://www.rm-industries.com/etch/docs/windows/)

Those constraints also shaped the configuration format. When I started building Etch in September 2026, I remembered
spending too much time on YAML indentation and quotation around home-directory paths. Python literals give me explicit
braces and brackets, comments, and trailing commas. The standard library can read the configuration as data with
`ast.literal_eval`, so Etch can keep the format without adding a parser dependency or executing the declarations as code.

## Start with the Etch template

**Create a repo from the [Etch template](https://github.com/rm-industries/etch-template).** Choose **Use this template**
on GitHub to get a small configuration repo with a pinned Etch checkout. Pick one piece of your current setup, such as
Git or your editor, and use [my dotfiles](https://github.com/rahul0705/dotfiles) as a reference when you build your own
module. The [getting started guide](https://www.rm-industries.com/etch/docs/getting-started/) walks through setup and
your first plan.
