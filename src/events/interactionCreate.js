const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

const { pickRandomWinners } = require("../utils/giveawayManager");
const {
  VERIFY_BUTTON_ID,
  resolveVerifyRole,
} = require("../utils/verificationPanel");

const TICKET_CATEGORY_ID = "1495799420015345744";
const STAFF_ROLE_ID = "1492335389149495528";
const TRANSCRIPT_CHANNEL_ID = "1495799937982791740";

module.exports = {
  name: "interactionCreate",
  async execute(interaction) {
    const client = interaction.client;

    const safeReply = async (options) => {
      try {
        if (interaction.replied || interaction.deferred) {
          return await interaction.followUp({
            ephemeral: true,
            ...options,
          });
        }

        return await interaction.reply({
          ephemeral: true,
          ...options,
        });
      } catch (err) {
        console.error("safeReply error:", err);
      }
    };

    function buildTranscript(messages, channel, closerTag) {
      const lines = [];

      lines.push(`Transcript for #${channel.name}`);
      lines.push(`Channel ID: ${channel.id}`);
      lines.push(`Guild: ${channel.guild.name}`);
      lines.push(`Closed by: ${closerTag}`);
      lines.push(`Created at: ${new Date().toISOString()}`);
      lines.push("=".repeat(60));
      lines.push("");

      for (const msg of messages.reverse()) {
        const created = new Date(msg.createdTimestamp).toISOString();
        const author = `${msg.author?.tag || "Unknown User"} (${msg.author?.id || "unknown"})`;
        const content = msg.content?.trim() || "[no text content]";

        lines.push(`[${created}] ${author}`);
        lines.push(content);

        if (msg.attachments?.size) {
          lines.push("Attachments:");
          for (const attachment of msg.attachments.values()) {
            lines.push(`- ${attachment.url}`);
          }
        }

        if (msg.embeds?.length) {
          lines.push(`Embeds: ${msg.embeds.length}`);
        }

        lines.push("");
      }

      return lines.join("\n");
    }

    try {
      // Slash commands
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        await command.execute(interaction, client);
        return;
      }

      // Buttons
      if (interaction.isButton()) {
        if (interaction.customId === VERIFY_BUTTON_ID) {
          const role = await resolveVerifyRole(interaction.guild);

          if (!role) {
            return await safeReply({
              content: "🪸 I could not find the Aqua role. Please ask staff to configure VERIFY_ROLE_ID or create a role named aqua.",
            });
          }

          const member = await interaction.guild.members
            .fetch(interaction.user.id)
            .catch(() => null);

          if (!member) {
            return await safeReply({
              content: "🪸 I could not find your server member profile.",
            });
          }

          if (member.roles.cache.has(role.id)) {
            return await safeReply({
              content: `🐚 You already have the ${role} role.`,
            });
          }

          try {
            await member.roles.add(role);
          } catch (error) {
            console.error("verification role add error:", error);
            return await safeReply({
              content: "🪸 I could not give you the Aqua role. Please make sure my bot role is above the Aqua role in Discord settings.",
            });
          }

          return await safeReply({
            content: `🌊 You are verified! The ${role} role has been added.`,
          });
        }

        if (interaction.customId === "vorvyn_order_ticket") {
          const existingTicket = interaction.guild.channels.cache.find((channel) => {
            if (channel.parentId !== TICKET_CATEGORY_ID) return false;
            if (!channel.topic) return false;
            return channel.topic.includes(`ticketOwner:${interaction.user.id}`);
          });

          if (existingTicket) {
            return await safeReply({
              content: `🪸 You already have an open order ticket: ${existingTicket}`,
            });
          }

          const ticketChannel = await interaction.guild.channels.create({
            name: `order-${interaction.user.username}`.toLowerCase(),
            type: ChannelType.GuildText,
            parent: TICKET_CATEGORY_ID,
            topic: `ticketOwner:${interaction.user.id} | type:order`,
            permissionOverwrites: [
              {
                id: interaction.guild.id,
                deny: [PermissionFlagsBits.ViewChannel],
              },
              {
                id: interaction.user.id,
                allow: [
                  PermissionFlagsBits.ViewChannel,
                  PermissionFlagsBits.SendMessages,
                  PermissionFlagsBits.ReadMessageHistory,
                  PermissionFlagsBits.AttachFiles,
                  PermissionFlagsBits.EmbedLinks,
                ],
              },
              {
                id: STAFF_ROLE_ID,
                allow: [
                  PermissionFlagsBits.ViewChannel,
                  PermissionFlagsBits.SendMessages,
                  PermissionFlagsBits.ReadMessageHistory,
                  PermissionFlagsBits.ManageChannels,
                  PermissionFlagsBits.AttachFiles,
                  PermissionFlagsBits.EmbedLinks,
                ],
              },
              {
                id: client.user.id,
                allow: [
                  PermissionFlagsBits.ViewChannel,
                  PermissionFlagsBits.SendMessages,
                  PermissionFlagsBits.ReadMessageHistory,
                  PermissionFlagsBits.ManageChannels,
                  PermissionFlagsBits.AttachFiles,
                  PermissionFlagsBits.EmbedLinks,
                ],
              },
            ],
          });

          const ticketEmbed = new EmbedBuilder()
            .setColor("#2f3136")
            .setTitle("<:vorvyntypo:1492367065040945284> Order Ticket")
            .setDescription(
              "Thank you for opening an **order** ticket. Please describe what you would like to order, include any relevant details, and a member of our team will assist you as soon as possible.\n\n-# Please remain patient while waiting for a response."
            )
            .setTimestamp();

          const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId("ticket_claim")
              .setLabel("Claim")
              .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
              .setCustomId("ticket_transcript")
              .setLabel("Transcript")
              .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
              .setCustomId("ticket_close")
              .setLabel("Close")
              .setStyle(ButtonStyle.Danger)
          );

          await ticketChannel.send({
            content: `${interaction.user} <@&${STAFF_ROLE_ID}>`,
            embeds: [ticketEmbed],
            components: [buttons],
          });

          return await safeReply({
            content: `🌊 Your order ticket has been created: ${ticketChannel}`,
          });
        }

        // Giveaway enter
        if (interaction.customId.startsWith("giveaway_enter_")) {
          const collection = client.db.collection("giveaways");
          const giveawayId = interaction.customId.replace("giveaway_enter_", "");
          const giveaway = await collection.findOne({ giveawayId });

          if (!giveaway) {
            return await safeReply({
              content: "🪸 Giveaway not found.",
            });
          }

          if (giveaway.ended) {
            return await safeReply({
              content: "🪸 This giveaway already ended.",
            });
          }

          const member = await interaction.guild.members
            .fetch(interaction.user.id)
            .catch(() => null);

          if (!member) {
            return await safeReply({
              content: "🪸 Could not check your roles.",
            });
          }

          const giveawayRoleId = giveaway.giveawayRoleId || giveaway.customerRoleId;
          const giveawayRole = await interaction.guild.roles
            .fetch(giveawayRoleId)
            .catch(() => null);

          if (!giveawayRole) {
            return await safeReply({
              content: "🪸 Giveaway role not found.",
            });
          }

          if (member.roles.highest.position < giveawayRole.position) {
            return await safeReply({
              content: "🪸 You must have the configured giveaway role or higher to join this giveaway.",
            });
          }

          const participants = Array.isArray(giveaway.participants)
            ? giveaway.participants
            : [];

          if (participants.includes(interaction.user.id)) {
            return await safeReply({
              content: "🐚 You already entered this giveaway.",
            });
          }

          await collection.updateOne(
            { giveawayId },
            { $addToSet: { participants: interaction.user.id } }
          );

          return await safeReply({
            content: `🌊 You entered the giveaway for **${giveaway.prize}**.`,
          });
        }

        // Giveaway reroll
        if (interaction.customId.startsWith("giveaway_reroll_")) {
          const collection = client.db.collection("giveaways");
          const giveawayId = interaction.customId.replace("giveaway_reroll_", "");
          const giveaway = await collection.findOne({ giveawayId });

          if (!giveaway) {
            return await safeReply({
              content: "🪸 Giveaway not found.",
            });
          }

          if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return await safeReply({
              content: "🪸 You do not have permission to reroll giveaways.",
            });
          }

          if (!giveaway.ended) {
            return await safeReply({
              content: "🪸 This giveaway has not ended yet.",
            });
          }

          const participants = Array.isArray(giveaway.participants)
            ? giveaway.participants
            : [];

          const existingWinnerIds = Array.isArray(giveaway.winnerIds)
            ? giveaway.winnerIds
            : [];

          const validParticipants = [];

          for (const userId of participants) {
            const member = await interaction.guild.members.fetch(userId).catch(() => null);
            if (!member) continue;

            const giveawayRoleId = giveaway.giveawayRoleId || giveaway.customerRoleId;
            const giveawayRole = await interaction.guild.roles
              .fetch(giveawayRoleId)
              .catch(() => null);

            if (!giveawayRole) continue;
            if (member.roles.highest.position < giveawayRole.position) continue;

            validParticipants.push(userId);
          }

          const filteredPool = validParticipants.filter(
            (id) => !existingWinnerIds.includes(id)
          );

          const winnerPool = filteredPool.length ? filteredPool : validParticipants;

          const newWinners = pickRandomWinners(winnerPool, giveaway.winnerCount);

          await collection.updateOne(
            { giveawayId },
            {
              $set: {
                winnerIds: newWinners,
                rerolledAt: Date.now(),
                rerolledBy: interaction.user.id,
              },
            }
          );

          const rerollEmbed = new EmbedBuilder()
            .setColor("#302c34")
            .setTitle("<:vorvyntypo:1492367065040945284> Vorvyn Giveaway Rerolled")
            .setDescription(
              `**Prize:** ${giveaway.prize}\n\n🐬 New Winner(s): ${
                newWinners.length
                  ? newWinners.map((id) => `<@${id}>`).join(", ")
                  : "No valid entries"
              }`
            )
            .setFooter({
              text: "Vorvyn · 2026",
            });

          await interaction.channel.send({ embeds: [rerollEmbed] });

          return await safeReply({
            content: "🌊 Giveaway rerolled.",
          });
        }

        // Claim ticket
        if (interaction.customId === "ticket_claim") {
          if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
            return await safeReply({
              content: "🪸 Only staff members can claim tickets.",
            });
          }

          const currentTopic = interaction.channel.topic || "";
          if (currentTopic.includes("claimedBy:")) {
            return await safeReply({
              content: "🪸 This ticket has already been claimed.",
            });
          }

          const updatedTopic = currentTopic
            ? `${currentTopic} | claimedBy:${interaction.user.id}`
            : `claimedBy:${interaction.user.id}`;

          await interaction.channel.setTopic(updatedTopic);

          const claimEmbed = new EmbedBuilder()
            .setColor("#2f3136")
            .setTitle("<:vorvyntypo:1492367065040945284>  Ticket Claimed!")
            .setDescription(`${interaction.user} has claimed this ticket and will be assisting shortly.`);

          await interaction.channel.send({ embeds: [claimEmbed] });

          return await safeReply({
            content: "🌊 You claimed this ticket.",
          });
        }

        // Transcript
        if (interaction.customId === "ticket_transcript") {
          if (
            !interaction.member.roles.cache.has(STAFF_ROLE_ID) &&
            !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)
          ) {
            return await safeReply({
              content: "🪸 Only staff can generate transcripts!",
            });
          }

          await interaction.deferReply({ ephemeral: true });

          const fetched = await interaction.channel.messages.fetch({ limit: 100 });
          const transcript = buildTranscript(
            Array.from(fetched.values()),
            interaction.channel,
            interaction.user.tag
          );

          const buffer = Buffer.from(transcript, "utf-8");
          const transcriptChannel = interaction.guild.channels.cache.get(TRANSCRIPT_CHANNEL_ID);

          if (!transcriptChannel) {
            return await interaction.editReply({
              content: "🪸 Transcript channel not found.",
            });
          }

          await transcriptChannel.send({
            content: `🐚 Transcript from ${interaction.channel} generated by ${interaction.user}`,
            files: [
              {
                attachment: buffer,
                name: `${interaction.channel.name}-transcript.txt`,
              },
            ],
          });

          return await interaction.editReply({
            content: "🌊 Transcript has been sent.",
          });
        }

        // Close ticket
        if (interaction.customId === "ticket_close") {
          const isStaff =
            interaction.member.roles.cache.has(STAFF_ROLE_ID) ||
            interaction.member.permissions.has(PermissionFlagsBits.ManageChannels);

          if (!isStaff) {
            return await safeReply({
              content: "🪸 Only staff can close tickets.",
            });
          }

          await interaction.deferReply({ ephemeral: true });

          const fetched = await interaction.channel.messages.fetch({ limit: 100 });
          const transcript = buildTranscript(
            Array.from(fetched.values()),
            interaction.channel,
            interaction.user.tag
          );

          const buffer = Buffer.from(transcript, "utf-8");
          const transcriptChannel = interaction.guild.channels.cache.get(TRANSCRIPT_CHANNEL_ID);

          if (transcriptChannel) {
            await transcriptChannel.send({
              content: `🐚 Final transcript from **${interaction.channel.name}** closed by ${interaction.user}`,
              files: [
                {
                  attachment: buffer,
                  name: `${interaction.channel.name}-transcript.txt`,
                },
              ],
            });
          }

          await interaction.editReply({
            content: "🌊 Closing ticket...",
          });

          setTimeout(async () => {
            try {
              await interaction.channel.delete();
            } catch (err) {
              console.error("Ticket delete error:", err);
            }
          }, 2000);

          return;
        }
      }

      // Dropdowns
      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === "status-type") {
          const activityType = parseInt(interaction.values[0], 10);

          const modal = new ModalBuilder()
            .setCustomId(`status-modal-${activityType}`)
            .setTitle("Let's Finish Up");

          const input = new TextInputBuilder()
            .setCustomId("status-text")
            .setLabel("What should my status say?")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder("Riding the tide")
            .setRequired(true);

          modal.addComponents(new ActionRowBuilder().addComponents(input));
          await interaction.showModal(modal);
          return;
        }

        return;
      }

      // Modal submits
      if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith("status-modal-")) {
          const activityType = parseInt(interaction.customId.split("-")[2], 10);
          const statusText = interaction.fields.getTextInputValue("status-text");

          await client.user.setActivity(statusText, { type: activityType });

          const username = interaction.user.globalName || interaction.user.username;

          const confirmEmbed = new EmbedBuilder()
            .setColor("#302c34")
            .setTitle(
              `<:vorvyntypo:1492367065040945284> Nice, ${username}! Loving the status change!`
            )
            .setDescription(
              `Successfully updated the bot status.\n\nFeed: **${statusText}**`
            )
            .setFooter({
              text: "Vorvyn · 2026",
            });

          return await safeReply({
            embeds: [confirmEmbed],
          });
        }

        return;
      }
    } catch (error) {
      console.error("interactionCreate error:", error);

      try {
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({
            content: "🪸 There was an error executing this interaction.",
            ephemeral: true,
          });
        } else {
          await interaction.reply({
            content: "🪸 There was an error executing this interaction.",
            ephemeral: true,
          });
        }
      } catch (err) {
        console.error("Failed to send interaction error response:", err);
      }
    }
  },
};
