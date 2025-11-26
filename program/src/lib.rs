use anchor_lang::prelude::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod casino {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn place_bet(ctx: Context<PlaceBet>, amount: u64, color: u8) -> Result<()> {
        let player = &mut ctx.accounts.player;
        let casino = &mut ctx.accounts.casino;
        
        // Logic for betting would go here
        // For MVP, we just log the bet
        msg!("Bet placed: {} on color {}", amount, color);
        
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}

#[derive(Accounts)]
pub struct PlaceBet<'info> {
    #[account(mut)]
    pub player: Signer<'info>,
    /// CHECK: This is the casino treasury account
    #[account(mut)]
    pub casino: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}
