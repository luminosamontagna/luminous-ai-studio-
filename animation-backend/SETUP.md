# Luminosa animation backend — deployment checklist (V7.9)

Status: frontend connection implemented; no dedicated Space has been created or validated yet. This is a prototype, not a production service.

## Zero-cost prerequisite
Check the signed-in Hugging Face account's Space creation/duplication hardware options. A free personal account must be verified, older than 30 days and in good standing for the free ZeroGPU hosting exception; at most two such Spaces. Do not choose paid hardware, upgrade a subscription, enter a billing method, or share account tokens. A hosted ZeroGPU Space still has shared compute quotas and queue limits. Ownership is not guaranteed dedicated GPU capacity. See https://huggingface.co/docs/hub/spaces-zerogpu and https://huggingface.co/docs/hub/spaces-overview.

## Candidate implementation
SadTalker is a portrait-plus-audio model, not full-body animation. The Apache-2.0-tagged Gradio template at https://huggingface.co/spaces/henrybit/SadTalker-Demo has a published source implementation using OpenTalker/SadTalker and the 256px checkpoints. The original Space was listed as paused at the time of review; it is a source template, not a live provider. Its own GPU reservation formula may exceed anonymous limits even for five-second clips. Do not assume duplication fixes that. Review upstream model, checkpoint and dependency terms before any commercial use.

If the account is eligible, use the template's Duplicate this Space option, select personal owner and a name such as luminosa-animation, and select free ZeroGPU only. Inspect the build logs and verify hardware remains free. The browser-direct prototype only connects to publicly accessible API endpoints; a private service will require a separate secure authenticated server design. Do not make sensitive data public. Do not embed tokens in GitHub Pages.

Alternative: an owner-controlled MoDA-compatible Space can be connected with the MoDA contract; it has not successfully rendered in Luminosa and is not recommended for production until tested and rights confirmed.

## Connect
Copy the actual Space application origin from the hosted Space's application/embed address (https://...hf.space, not the repository URL). In Speaking Character Studio choose the matching engine, enter the origin and Check backend connection. The preflight fetches only API schema and never uploads a portrait or audio. It checks the exact endpoint and parameter order.
- SadTalker: /generate(source_image, driven_audio, preprocess, still_mode, pose_style, expression_scale)
- MoDA: /generate_motion(source_image_path, driving_audio_path, emotion_name, cfg_scale)

Once the API is verified, select a front-facing fictional human portrait and an approved speech clip <=5 seconds. Authorize that exact destination and render once. Inspect Space runtime logs on failure. If quota fails, stop; no retries or paid hardware without a separate decision. Successful videos save locally with original sound. The silent timeline exporter does not preserve source sound.

## Quality and release gates
1. Hosted Space starts and API schema matches.
2. One actual video with the correct voice and visible lip movement.
3. Manual review of identity, mouth sync, eye and head movement, and audio quality.
4. Verify device playback and autosave.
5. Test multiple characters, then motion and audio-aware assembly.
6. Before a public release: protected job authorization, storage cleanup, abuse controls, quotas, privacy and commercial licensing review.
No step is marked complete just because a URL responds. No private media or keys are committed.
