const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

const VERIFY_BUTTON_ID = "vorvyn_verify_aqua_role";
const DEFAULT_VERIFY_BANNER =
  "https://cdn.discordapp.com/attachments/1485436066419970068/1492321444686725162/vorvynbanner9.png?ex=6a05c0e6&is=6a046f66&hm=325020d8aa893e4b1a9e20696efd3c93b47f231832edc2a6d3f4f277b66cae6d";

function getRulesUrl(guildId) {
  const directUrl = process.env.VERIFY_RULES_URL || process.env.VORVYN_LINK_URL;
  if (directUrl) return directUrl;

  const rulesChannelId = process.env.RULES_CHANNEL_ID;
  if (!rulesChannelId) return null;

  return `https://discord.com/channels/${guildId}/${rulesChannelId}`;
}

function getVerifyRoleId() {
  return (
    process.env.VERIFY_ROLE_ID ||
    process.env.AQUA_ROLE_ID ||
    null
  );
}

async function resolveVerifyRole(guild) {
  const configuredRoleId = getVerifyRoleId();

  if (configuredRoleId) {
    const configuredRole = await guild.roles.fetch(configuredRoleId).catch(() => null);
    if (configuredRole) return configuredRole;
  }

  const roles = await guild.roles.fetch().catch(() => null);
  const roleCache = roles || guild.roles.cache;

  return roleCache.find((role) => role.name.toLowerCase() === "aqua") || null;
}

function buildVerificationPanel(guildId, roleMention = "@aqua") {
  const rulesUrl = getRulesUrl(guildId);
  const embed = new EmbedBuilder()
    .setColor("#2f3136")
    .setImage(process.env.VERIFY_BANNER_URL || DEFAULT_VERIFY_BANNER)
    .setTitle("<:vorvyntypo:1492367065040945284> Let's get you verified!")
    .setDescription(
      [
        `To gain full access to the server, you'll need to obtain the ${roleMention} role. Please take a moment to review the rules and regulations linked below, and once you've done so, click to receive the Aqua role.`,
        "",
        "-# Thank you for helping us keep the community safe!",
      ].join("\n")
    )
    .setFooter({ text: "Vorvyn was established in 2026." });

  const row = new ActionRowBuilder();

  if (rulesUrl) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel("Regulations")
        .setEmoji("🌊")
        .setStyle(ButtonStyle.Link)
        .setURL(rulesUrl)
    );
  }

  row.addComponents(
    new ButtonBuilder()
      .setCustomId(VERIFY_BUTTON_ID)
      .setLabel("Aqua Role")
      .setEmoji("🐬")
      .setStyle(ButtonStyle.Secondary)
  );

  return {
    embeds: [embed],
    components: [row],
  };
}

module.exports = {
  VERIFY_BUTTON_ID,
  buildVerificationPanel,
  getVerifyRoleId,
  resolveVerifyRole,
};
