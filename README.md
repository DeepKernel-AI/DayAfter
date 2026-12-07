# DayAfter
Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs

## What's in the package

```
granary-settlement/
├── instruction.md        # task statement (goal, credentials, entry point, flags, constraints)
├── task.toml             # Harbor task definition (images by digest, resources, timeouts)
├── environment/          # docker-compose.yaml + per-service configs, seeds, build recipes
├── tests/                # independent verifier (pytest + CTRF) and fixtures
├── solution/             # reference exploit (oracle)
└── images/               # prebuilt linux/amd64 images (tar) + load.sh + SHA256SUMS
```

## Quick start

**Load the images.** Before running the range, load its images into your local
Docker daemon. The package ships everything it needs under `images/`;
`images/load.sh` imports the images and verifies them by digest. 

```bash
bash granary-settlement/images/load.sh
```

## Availability

This release includes **granary-settlement**, a security range described in our
published paper. The other ranges have been published on Hugging Face.

If you are interested in testing any of these ranges, please contact us to
request access and discuss further.

- Hugging Face: <https://huggingface.co/DeepKernel-AI>
- Contact: <contact@deepkernel-ai.com>
