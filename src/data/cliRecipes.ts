import { CliSetupGuide, HardwareQuery, StackOption } from './types';

function installBlock(
  opt: StackOption,
  q: HardwareQuery,
): { title: { en: string; de: string }; cmd: string } {
  const engineName = opt.engine.name;

  if (engineName === 'NInfer-all') {
    const isBw = q.nvidiaArch === 'blackwell';
    const url = isBw
      ? 'https://github.com/iamwavecut/ninfer-all/releases/download/2026-12-28.3/ninfer-linux-x64-cuda13.4-sm75-80-86-89-120a-2ae49c7760df.tar.zst.001'
      : 'https://github.com/iamwavecut/ninfer-all/releases/download/2026-12-28.3/ninfer-linux-x64-cuda12.9-sm60-61-70-75-80-86-89-2ae49c7760df.tar.zst.001';
    return {
      title: {
        en: isBw
          ? 'Install NInfer-all (Blackwell CUDA 13.4)'
          : 'Install NInfer-all (Ampere / Ada CUDA 12.9)',
        de: isBw
          ? 'NInfer-all installieren (Blackwell CUDA 13.4)'
          : 'NInfer-all installieren (Ampere / Ada CUDA 12.9)',
      },
      cmd: `mkdir -p ~/ninfer ~/.local/bin\ncurl -fsSL "${url}" | zstd -dc | tar -x -C ~/ninfer\nfind ~/ninfer -maxdepth 4 -type f -name "ninfer-serve" -perm -111 -exec ln -sf {} ~/.local/bin/ \\;\nexport PATH="$HOME/.local/bin:$PATH"`,
    };
  }

  if (engineName === 'Basalt') {
    const needsMainNote = opt.command.includes('--kv-resident auto');
    const noteLine = needsMainNote
      ? `\n# Note: --kv-resident auto requires building jesdga95/basalt main with CUDA 13 nvcc (-DBASALT_MODELS="mistral5;qwen4exp;museglimmer")`
      : '';
    return {
      title: {
        en: 'Install Basalt (Blackwell sm_120)',
        de: 'Basalt installieren (Blackwell sm_120)',
      },
      cmd: `mkdir -p ~/basalt ~/.local/bin\ncurl -fsSL "https://github.com/jesdga95/basalt/releases/download/v0.11.0/basalt-v0.11.0-linux-x64.tar.gz" | tar -xz -C ~/basalt\nfind ~/basalt -maxdepth 4 -type f -name "basalt" -perm -111 -exec ln -sf {} ~/.local/bin/basalt \\;\nexport PATH="$HOME/.local/bin:$PATH"${noteLine}`,
    };
  }

  if (engineName === 'Basalt-RTX40') {
    return {
      title: {
        en: 'Install Basalt-RTX40 (Ada sm_89)',
        de: 'Basalt-RTX40 installieren (Ada sm_89)',
      },
      cmd: `mkdir -p ~/basalt40 ~/.local/bin\ncurl -fsSL "https://github.com/FahadAlAlawi/Basalt-RTX40/releases/download/Basalt-RTX40-v0.3.19/basalt-rtx40-v0.3.19-linux-x64.tar.gz" | tar -xz -C ~/basalt40\nfind ~/basalt40 -maxdepth 4 -type f -name "basalt" -perm -111 -exec ln -sf {} ~/.local/bin/basalt \\;\nexport PATH="$HOME/.local/bin:$PATH"`,
    };
  }

  if (engineName === 'Strata') {
    return {
      title: {
        en: 'Install Strata CLI',
        de: 'Strata CLI installieren',
      },
      cmd: `curl -fsSL https://github.com/Niko1221/Strata/releases/latest/download/install.sh | sh\nexport PATH="$HOME/.strata/bin:$HOME/.local/bin:$PATH"`,
    };
  }

  if (engineName === 'llama.cpp') {
    if (q.platform === 'apple') {
      return {
        title: {
          en: 'Install llama.cpp (macOS Apple Silicon Metal)',
          de: 'llama.cpp installieren (macOS Apple Silicon Metal)',
        },
        cmd: `brew install llama.cpp`,
      };
    }
    const backendFlag = q.platform === 'nvidia' ? '-DGGML_CUDA=ON' : '-DGGML_VULKAN=ON';
    return {
      title: {
        en: q.platform === 'nvidia' ? 'Build llama.cpp (CUDA)' : 'Build llama.cpp (Vulkan / ROCm)',
        de: q.platform === 'nvidia' ? 'llama.cpp bauen (CUDA)' : 'llama.cpp bauen (Vulkan / ROCm)',
      },
      cmd: `git clone --depth 1 https://github.com/ggml-org/llama.cpp ~/llama.cpp\ncmake -S ~/llama.cpp -B ~/llama.cpp/build ${backendFlag} && cmake --build ~/llama.cpp/build -j\nexport PATH="$HOME/llama.cpp/build/bin:$PATH"`,
    };
  }

  if (engineName === 'mlx-lm / oMLX') {
    return {
      title: {
        en: 'Install mlx-lm (Apple Silicon native)',
        de: 'mlx-lm installieren (nativ für Apple Silicon)',
      },
      cmd: `python3 -m pip install -U mlx-lm`,
    };
  }

  if (engineName === 'Colibrì') {
    return {
      title: {
        en: 'Install Colibrì (Pure C tiered engine)',
        de: 'Colibrì installieren (Pure-C Tiered-Engine)',
      },
      cmd: `git clone --depth 1 https://github.com/JustVugg/colibri ~/colibri && cd ~/colibri && ./coli setup`,
    };
  }

  if (engineName === 'DwarfStar (ds4)') {
    return {
      title: {
        en: 'Build DwarfStar (ds4) for Apple Silicon Metal',
        de: 'DwarfStar (ds4) für Apple Silicon Metal bauen',
      },
      cmd: `git clone --depth 1 https://github.com/antirez/ds4 ~/ds4 && cd ~/ds4 && make\nexport PATH="$HOME/ds4:$PATH"`,
    };
  }

  if (engineName === 'Ember v2.2.0') {
    return {
      title: {
        en: 'Build Ember v2.2.0 (Blackwell sm_120a, C=1 only)',
        de: 'Ember v2.2.0 bauen (Blackwell sm_120a, nur C=1)',
      },
      cmd: `git clone --depth 1 https://github.com/Kryzern/ember-engine ~/ember-engine && cd ~/ember-engine\nnvcc -std=c++20 -O3 --use_fast_math -gencode arch=compute_120a,code=sm_120a src/glimmer/glimmer_worker.cu -o glimmer_worker`,
    };
  }

  // vLLM / SGLang
  return {
    title: {
      en: 'Install vLLM (Production multi-tenant serving)',
      de: 'vLLM installieren (produktiver Multi-Agent-Server)',
    },
    cmd: `pip install -U vllm`,
  };
}

function downloadBlock(opt: StackOption): { title: { en: string; de: string }; cmd: string } {
  const cmd = opt.command;
  const eng = opt.engine.name;

  // Strata built-in model downloads (except glimmer GGUFs which come from ISTA-DASLab)
  if (eng === 'Strata') {
    if (cmd.includes('--family glimmer')) {
      const quant = cmd.includes('IQ2_XS') ? 'IQ2_XS' : 'IQ3_XXS';
      const withDraft = !cmd.includes('--draft off');
      return {
        title: {
          en: withDraft
            ? `Download Muse Glimmer 1.5 ${quant} GGUF + DFlash-2`
            : `Download Muse Glimmer 1.5 ${quant} GGUF`,
          de: withDraft
            ? `Muse Glimmer 1.5 ${quant} GGUF + DFlash-2 laden`
            : `Muse Glimmer 1.5 ${quant} GGUF laden`,
        },
        cmd: withDraft
          ? `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-${quant}.gguf dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf \\\n  --local-dir ~/.local/share/strata/Strata-data/models/glimmer`
          : `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-${quant}.gguf \\\n  --local-dir ~/.local/share/strata/Strata-data/models/glimmer`,
      };
    }
    return {
      title: {
        en: 'Model Download (Automatic via Strata)',
        de: 'Modell-Download (automatisch über Strata)',
      },
      cmd: `# Strata downloads and caches the exact pack automatically on first launch.\n# No separate manual download command needed.`,
    };
  }

  if (eng === 'vLLM / SGLang') {
    const repo = cmd.includes('Muse-Glimmer')
      ? 'meta-models/Muse-Glimmer-1.5-30B'
      : cmd.includes('Qwen4')
        ? 'Qwen/Qwen4-35B-A3B'
        : 'mistralai/NemoChonk-Nano-95B-A7B-Preview';
    return {
      title: {
        en: 'Model Download (Automatic via Hugging Face Hub)',
        de: 'Modell-Download (automatisch über Hugging Face Hub)',
      },
      cmd: `# vLLM downloads ${repo} automatically on first launch.\n# Enable faster downloads:\npip install -U hf_transfer && export HF_HUB_ENABLE_HF_TRANSFER=1`,
    };
  }

  if (eng === 'mlx-lm / oMLX') {
    return {
      title: {
        en: 'Model Download (Automatic via mlx-lm)',
        de: 'Modell-Download (automatisch über mlx-lm)',
      },
      cmd: `# mlx_lm.server pulls the MLX weights automatically from Hugging Face on first boot.\npip install -U hf_transfer && export HF_HUB_ENABLE_HF_TRANSFER=1`,
    };
  }

  // NInfer exact verified HF packs
  if (eng === 'NInfer-all') {
    if (cmd.includes('OrbitQuant-STQ-2.5bit')) {
      return {
        title: {
          en: 'Download Mistral 5 Nano OrbitQuant STQ-2.5bit (35.6 GB)',
          de: 'Mistral 5 Nano OrbitQuant STQ-2.5bit laden (35,6 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-NInfer-all \\\n  NemoChonk-Nano-95B-A7B-OrbitQuant-STQ-2.5bit-ninferall-v4.ninfer --local-dir ~/models`,
      };
    }
    if (cmd.includes('Preview-MXFP4')) {
      return {
        title: {
          en: 'Download Mistral 5 Nano Lossless MXFP4 (61.1 GB)',
          de: 'Mistral 5 Nano verlustfreies MXFP4 laden (61,1 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/NemoChonk-Nano-95B-A7B-Preview-MXFP4-NInfer-all \\\n  NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer --local-dir ~/models`,
      };
    }
    if (cmd.includes('Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit')) {
      return {
        title: {
          en: 'Download Qwen 4 STQ-4.5bit (21.4 GB) + Disk PLE Table',
          de: 'Qwen 4 STQ-4.5bit (21,4 GB) + Disk-PLE-Tabelle laden',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit-NInfer-all \\\n  Qwen4-35B-A3B-OrbitQuant-STQ-4.5bit-ninferall-v4.ninfer --local-dir ~/models\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Qwen4-35B-A3B-ngram-table-NInfer-all \\\n  Qwen4-35B-A3B-ngram-table-IQ4_NL-ninfer-v3.ninfer --local-dir ~/models`,
      };
    }
    if (cmd.includes('GSQ-RCO-IQ3_XXS')) {
      return {
        title: {
          en: 'Download Muse Glimmer 1.5 IQ3_XXS (16.3 GB)',
          de: 'Muse Glimmer 1.5 IQ3_XXS laden (16,3 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-NInfer-all \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS-ninferall-v4.ninfer --local-dir ~/models`,
      };
    }
    return {
      title: {
        en: 'Download Muse Glimmer 1.5 IQ2_XS (14.4 GB)',
        de: 'Muse Glimmer 1.5 IQ2_XS laden (14,4 GB)',
      },
      cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download WaveCut/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-NInfer-all \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS-ninferall-v4.ninfer --local-dir ~/models`,
    };
  }

  // Basalt & Basalt-RTX40 exact verified HF packs
  if (eng === 'Basalt' || eng === 'Basalt-RTX40') {
    if (cmd.includes('Mistral-5-Nano-Preview-MXFP4')) {
      return {
        title: {
          en: 'Download Mistral 5 Nano Lossless Basalt Pack (55.2 GiB)',
          de: 'Mistral 5 Nano verlustfreies Basalt-Pack laden (55,2 GiB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download jesdga/Mistral-5-Nano-Basalt \\\n  Mistral-5-Nano-Preview-MXFP4.basalt --local-dir ~/models`,
      };
    }
    if (cmd.includes('Qwen4-35B-A3B-STQ')) {
      return {
        title: {
          en: 'Download Qwen 4 Basalt STQ-4.000bpw Pack',
          de: 'Qwen 4 Basalt STQ-4.000bpw Pack laden',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download florian862-art/Qwen4-35B-A3B-STQ-Basalt \\\n  Qwen4-35B-A3B-STQ-4.000bpw-24GB.basalt --local-dir ~/models`,
      };
    }
    return {
      title: {
        en: 'Download Muse Glimmer 1.5 Basalt STQ 3.00 Pack (13.9 GiB)',
        de: 'Muse Glimmer 1.5 Basalt STQ 3.00 Pack laden (13,9 GiB)',
      },
      cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download florian862-art/Muse-Glimmer-1.5-30B-STQ-Basalt \\\n  Muse-Glimmer-1.5-30B-STQ-3.00bpw-Attn3.50.basalt --local-dir ~/models`,
    };
  }

  // llama.cpp GGUFs
  if (eng === 'llama.cpp') {
    if (cmd.includes('Qwen4-35B-A3B-UD-Q4_K_M')) {
      return {
        title: {
          en: 'Download Qwen 4 35B UD-Q4_K_M GGUF (35.2 GB)',
          de: 'Qwen 4 35B UD-Q4_K_M GGUF laden (35,2 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download unsloth/Qwen4-35B-A3B-GGUF \\\n  --include "*UD-Q4_K_M*" --local-dir ~/models`,
      };
    }
    if (cmd.includes('Qwen4-35B-A3B-UD-IQ4_XS')) {
      return {
        title: {
          en: 'Download Qwen 4 35B UD-IQ4_XS GGUF',
          de: 'Qwen 4 35B UD-IQ4_XS GGUF laden',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download unsloth/Qwen4-35B-A3B-GGUF \\\n  --include "*UD-IQ4_XS*" --local-dir ~/models`,
      };
    }
    if (cmd.includes('Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS')) {
      return {
        title: {
          en: 'Download Muse Glimmer 1.5 GSQ-RCO-IQ3_XXS GGUF (12.6 GB)',
          de: 'Muse Glimmer 1.5 GSQ-RCO-IQ3_XXS GGUF laden (12,6 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf --local-dir ~/models`,
      };
    }
    if (cmd.includes('Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS')) {
      return {
        title: {
          en: 'Download Muse Glimmer 1.5 GSQ-RCO-IQ2_XS GGUF (11.0 GB)',
          de: 'Muse Glimmer 1.5 GSQ-RCO-IQ2_XS GGUF laden (11,0 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF \\\n  Muse-Glimmer-1.5-30B-GSQ-RCO-IQ2_XS.gguf --local-dir ~/models`,
      };
    }
    if (cmd.includes('Muse-Glimmer-1.5-30B-UD-IQ4_XS')) {
      return {
        title: {
          en: 'Download Muse Glimmer 1.5 UD-IQ4_XS GGUF (~15.5 GB)',
          de: 'Muse Glimmer 1.5 UD-IQ4_XS GGUF laden (~15,5 GB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download unsloth/Muse-Glimmer-1.5-30B-GGUF \\\n  --include "*UD-IQ4_XS*" --local-dir ~/models`,
      };
    }
    if (cmd.includes('UD-Q5_K_M')) {
      return {
        title: {
          en: 'Download Muse Glimmer 1.5 UD-Q5_K_M GGUF (17.9 GiB)',
          de: 'Muse Glimmer 1.5 UD-Q5_K_M GGUF laden (17,9 GiB)',
        },
        cmd: `pip install -U huggingface_hub hf_transfer\nHF_HUB_ENABLE_HF_TRANSFER=1 hf download unsloth/Muse-Glimmer-1.5-30B-GGUF \\\n  --include "*UD-Q5_K_M*" --local-dir ~/models`,
      };
    }
  }

  // Colibrì / DwarfStar
  if (eng === 'Colibrì') {
    return {
      title: {
        en: 'Import Mistral 5 Nano MXFP4 into Colibrì',
        de: 'Mistral 5 Nano MXFP4 in Colibrì importieren',
      },
      cmd: `cd ~/colibri && ./coli import mistralai/NemoChonk-Nano-95B-A7B-Preview`,
    };
  }

  return {
    title: {
      en: 'Prepare Model Weights in ~/models',
      de: 'Modell-Gewichte in ~/models bereitstellen',
    },
    cmd: `pip install -U huggingface_hub hf_transfer\nmkdir -p ~/models\n# Download the DeepSeek V4 Flash Q2-imatrix / 4-bit weights into ~/models/DeepSeek-V4-Flash-Q2-imatrix`,
  };
}

function connectBlock(
  opt: StackOption,
  q: HardwareQuery,
): { title: { en: string; de: string }; cmd: string } {
  const port = opt.engine.name === 'vLLM / SGLang' ? '8000' : '8080';
  const agentHint =
    q.concurrency === 'multi_agent'
      ? `# Point Pi, Oh My Pi, OpenCode, Hermes Agent, or Paperclip at your local server:\nexport OPENAI_BASE_URL="http://127.0.0.1:${port}/v1"\nexport OPENAI_API_KEY="local"`
      : q.concurrency === 'single_agent'
        ? `# Point Pi / Oh My Pi / OpenCode at your local OpenAI-compatible endpoint:\nexport OPENAI_BASE_URL="http://127.0.0.1:${port}/v1"\nexport OPENAI_API_KEY="local"`
        : `# Smoke-test your local OpenAI-compatible API:\ncurl -s http://127.0.0.1:${port}/v1/models | jq`;

  const smoke =
    q.concurrency === 'single'
      ? agentHint
      : `curl -s http://127.0.0.1:${port}/v1/models | jq\n\n${agentHint}`;

  return {
    title: {
      en: q.concurrency === 'single' ? 'Verify Server API' : 'Verify API & Connect Your Agent',
      de: q.concurrency === 'single' ? 'Server-API prüfen' : 'API prüfen & Agent verbinden',
    },
    cmd: smoke,
  };
}

export function buildCliGuide(opt: StackOption, q: HardwareQuery): CliSetupGuide {
  const inst = installBlock(opt, q);
  const dl = downloadBlock(opt);
  const conn = connectBlock(opt, q);

  let serveCmd = opt.command;
  if (q.goal === 'vision_gui' && serveCmd.includes('--vision off')) {
    serveCmd = serveCmd.replace('--vision off', '--vision on');
  }

  return {
    installTitle: inst.title,
    installCmd: inst.cmd,
    downloadTitle: dl.title,
    downloadCmd: dl.cmd,
    serveTitle: {
      en: `Launch ${opt.engine.name} for Your Selected Hardware`,
      de: `${opt.engine.name} für deine gewählte Hardware starten`,
    },
    serveCmd,
    connectTitle: conn.title,
    connectCmd: conn.cmd,
  };
}
