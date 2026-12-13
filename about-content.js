export const aboutParagraphs=[
 "I'm Halcyon, a 3D artist and visual designer. I work across XR, real-time 3D and motion, with a focus on storytelling, cultural heritage and spatial experiences.",
 "This site brings together 20 projects, around half of them in XR. They include AR for phones and smart glasses, spatial computing, VR and interactive games, 3D animation, virtual humans, installations and naked-eye 3D campaigns, made for cultural tourism, exhibitions, brands and my own practice.",
 "I can take a piece from concept and visual direction through modelling, lighting, animation and compositing, then into a real-time engine. I work mainly in Cinema 4D, Octane, Unreal Engine and Unity, with Marvelous Designer, TouchDesigner, Photoshop, Illustrator, After Effects and Premiere Pro alongside.",
 "Into the Thangka was selected for the SIGGRAPH Asia 2026 poster programme, and AR Panda House for Rokid's annual innovation showcase. My AR scenes were part of the 2023 Macau Light Festival, and two of my studio projects drew more than 2,800 likes and saves on RedNote.",
];

export const aboutSocialLinks=`<div class="about-socials" aria-label="Social profiles"><a href="https://www.instagram.com/halcyonchen_/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="icon-dot" cx="17.5" cy="6.5" r="1"/></svg><span>Instagram</span></a><a href="https://www.linkedin.com/in/halcyonchen" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 10v7 M11.5 17v-7 M11.5 13c0-4 5-4 5 0v4"/><circle class="icon-dot" cx="7.5" cy="7" r="1"/></svg><span>LinkedIn</span></a></div>`;

export const aboutContent='<h2>Halcyon Chen.</h2>'+aboutParagraphs.map(text=>`<p>${text}</p>`).join('')+aboutSocialLinks;
