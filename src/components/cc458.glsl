// Body-local meters, taken before model, part, hinge or camera transforms.
// vTriPos in the existing paint shader already supplies this value.
// One unpremultiplied sRGB atlas, uploaded with flipY = false.
uniform sampler2D ccGraphic;
vec3 ccLivery(vec3 base, vec3 p) {
    float u = (p.x + 2.4) / 4.8;
    float across = abs(p.y);
    vec2 topUV = vec2(u, (0.72 + p.y) / 3.6);
    float sideOrigin = p.y < 0.0 ? 1.87 : 2.95;
    vec2 sideUV = vec2(u, (sideOrigin - p.z) / 3.6);
    vec4 topInk = texture2D(ccGraphic, topUV);
    vec4 sideInk = texture2D(ccGraphic, sideUV);
    float topMask = 1.0 - smoothstep(0.625, 0.689, across);
    float sideMask = smoothstep(0.56, 0.73, across)
                   * (1.0 - smoothstep(0.36, 0.41, p.z));
    vec3 under = mix(base, topInk.rgb, topInk.a * topMask);
    return mix(under, sideInk.rgb, sideInk.a * sideMask);
}
