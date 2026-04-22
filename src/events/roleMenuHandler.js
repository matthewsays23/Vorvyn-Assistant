const {
  ActionRowBuilder,
  StringSelectMenuBuilder,
} = require("discord.js");

module.exports = {
  name: "interactionCreate",

  async execute(interaction, client) {
    // Button click
    if (interaction.isButton()) {
      if (interaction.customId === "notification_roles") {
        const menu = new StringSelectMenuBuilder()
          .setCustomId("notification_select")
          .setPlaceholder("Select your notification roles")
          .setMinValues(1)
          .setMaxValues(4)
          .addOptions([
            {
              label: "Artistry Feed",
              value: "feed",
            },
            {
              label: "Partnerships",
              value: "partnerships",
            },
            {
              label: "Giveaways",
              value: "giveaways",
            },
            {
              label: "Marketplace",
              value: "marketplace",
            },
          ]);

        const row = new ActionRowBuilder().addComponents(menu);

        return interaction.reply({
          content: "Select your notification roles:",
          components: [row],
          ephemeral: true,
        });
      }

      if (interaction.customId === "pronoun_roles") {
        const menu = new StringSelectMenuBuilder()
          .setCustomId("pronoun_select")
          .setPlaceholder("Select your pronoun roles")
          .setMinValues(1)
          .setMaxValues(3)
          .addOptions([
            {
              label: "He/Him",
              value: "he_him",
            },
            {
              label: "She/Her",
              value: "she_her",
            },
            {
              label: "They/Them",
              value: "they_them",
            },
            {
              label: "Other",
              value: "other",
            },
          ]);

        const row = new ActionRowBuilder().addComponents(menu);

        return interaction.reply({
          content: "Select your pronoun roles:",
          components: [row],
          ephemeral: true,
        });
      }
    }

    // Dropdown select
    if (interaction.isStringSelectMenu()) {
      const member = interaction.member;

      if (interaction.customId === "notification_select") {
        const rolesMap = {
          feed: "1492584725125136525",
          partnerships: "1492584792540188902",
          giveaways: "1492584807849398555",
          marketplace: "1492584824941187173",
        };

        try {
          for (const value of interaction.values) {
            const roleId = rolesMap[value];
            if (!roleId) continue;

            if (member.roles.cache.has(roleId)) {
              await member.roles.remove(roleId);
            } else {
              await member.roles.add(roleId);
            }
          }
        } catch (error) {
          console.error("notification role update error:", error);
          return interaction.reply({
            content: "🪸 I could not update one of those roles. Please make sure my bot role is above the roles in Discord settings.",
            ephemeral: true,
          });
        }

        return interaction.reply({
          content: "🌊 Your notification roles have been updated.",
          ephemeral: true,
        });
      }

      if (interaction.customId === "pronoun_select") {
        const rolesMap = {
          he_him: "1496496002205487114",
          she_her: "1496495979950641274",
          they_them: "1496496025563566080",
          other: "1496496044010373141",
        };

        try {
          for (const value of interaction.values) {
            const roleId = rolesMap[value];
            if (!roleId) continue;

            if (member.roles.cache.has(roleId)) {
              await member.roles.remove(roleId);
            } else {
              await member.roles.add(roleId);
            }
          }
        } catch (error) {
          console.error("pronoun role update error:", error);
          return interaction.reply({
            content: "🪸 I could not update one of those roles. Please make sure my bot role is above the roles in Discord settings.",
            ephemeral: true,
          });
        }

        return interaction.reply({
          content: "🐬 Your pronoun roles have been updated.",
          ephemeral: true,
        });
      }
    }
  },
};
