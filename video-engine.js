/* Luminosa AI Movie Studio 4.0
   Wan 2.2 Video Generation Engine */

window.LuminosaVideoEngine = {
  space: "AST-1320/Wan-2.2-14B-Image-to-Video-Lightning",

  async generate(image, prompt, settings = {}) {
    if (!(image instanceof Blob)) {
      throw new Error("Please select a valid image.");
    }

    if (!prompt || !prompt.trim()) {
      throw new Error("Please enter a video prompt.");
    }

    if (settings.ageConfirmed !== true) {
      throw new Error("Provider eligibility confirmation required.");
    }

    const { Client, handle_file } = await import(
      "https://cdn.jsdelivr.net/npm/@gradio/client/+esm"
    );

    const client = await Client.connect(this.space);

    const result = await client.predict("/generate_video", {
      input_image: handle_file(image),
      last_image: null,
      prompt: prompt.trim(),
      steps: 6,
      negative_prompt: "blurry, distorted, low quality, flickering, deformed anatomy, inconsistent character, subtitles, watermark",
      duration_seconds: Math.min(20.1, Math.max(0.5, Number(settings.duration) || 5.1)),
      guidance_scale: 1,
      guidance_scale_2: 1,
      seed: 0,
      randomize_seed: true,
      quality: 6,
      scheduler: "UniPCMultistep",
      flow_shift: 3.0,
      frame_multiplier: "16",
      safe_mode: true,
      auto_lora_enabled: false,
      video_component: true,
      age_confirmed: settings.ageConfirmed
    });

    const video = result.data?.[1] || result.data?.[0];
    const url = video?.url || video?.video?.url;

    if (!url) {
      throw new Error("No video URL returned by the provider.");
    }

    return {
      success: true,
      videoUrl: url,
      seed: result.data?.[2],
      engine: "Wan 2.2 14B"
    };
  }
};

console.log("Luminosa Video Engine 4.0 loaded.");
