import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import './RouletteGame.css';

const socket = io('http://localhost:5000');

const RouletteGame = () => {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();

    const [timer, setTimer] = useState('00:00');
    const [gameState, setGameState] = useState('waiting');
    const [history, setHistory] = useState([]);
    const [betAmount, setBetAmount] = useState('');
    const [players, setPlayers] = useState({ red: [], green: [], black: [] });
    const casesCaruselRef = useRef(null);

    useEffect(() => {
        socket.on('rouletteStartCountDown', (response) => {
            setGameState('waiting');
            setTimer(`00:${response.count < 10 ? '0' + response.count : response.count}`);
        });

        socket.on('rouletteGameStarted', (response) => {
            setGameState('rolling');
            spinWheel(response);
        });

        socket.on('rouletteStoppedUpdate', (response) => {
            setGameState('rolled');
            setHistory(response);
        });

        socket.on('rouletteJoinedByUser', (response) => {
            const newPlayers = { red: [], green: [], black: [] };
            response.forEach(p => {
                if (p.selected_color === 'danger') newPlayers.red.push(p);
                else if (p.selected_color === 'green') newPlayers.green.push(p);
                else if (p.selected_color === 'black') newPlayers.black.push(p);
            });
            setPlayers(newPlayers);
        });

        return () => {
            socket.off('rouletteStartCountDown');
            socket.off('rouletteGameStarted');
            socket.off('rouletteStoppedUpdate');
            socket.off('rouletteJoinedByUser');
        };
    }, []);

    const spinWheel = (data) => {
        console.log('Spinning wheel to', data.stopPosition);
    };

    const placeBet = async (color) => {
        if (!publicKey) return alert('Please connect your wallet!');
        if (!betAmount) return alert('Enter bet amount');

        try {
            // Create a transaction to send SOL to the casino treasury
            // For MVP, we are just sending to a random address (simulating treasury)
            const treasury = new PublicKey("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS"); // Replace with actual program ID/treasury
            const transaction = new Transaction().add(
                SystemProgram.transfer({
                    fromPubkey: publicKey,
                    toPubkey: treasury,
                    lamports: parseFloat(betAmount) * LAMPORTS_PER_SOL,
                })
            );

            const signature = await sendTransaction(transaction, connection);
            await connection.confirmTransaction(signature, 'processed');
            console.log('Transaction successful:', signature);

            // Notify backend
            socket.emit('bettingStart', {
                user_id: publicKey.toString(),
                bet_amount: betAmount,
                btn_click: color,
                signature: signature
            }, (response) => {
                if (response.status === 'success') {
                    console.log('Bet placed on backend');
                } else {
                    alert(response.message);
                }
            });

        } catch (error) {
            console.error('Error placing bet:', error);
            alert('Transaction failed!');
        }
    };

    return (
        <div className="roulette-game">
            <div className="timer">{timer}</div>
            <div className="wheel-container" ref={casesCaruselRef}>
                <div className="wheel-placeholder">Roulette Wheel</div>
            </div>

            <div className="history">
                {history.map((h, i) => (
                    <span key={i} className={`badge ${h.game_stopped_on}`}>{h.game_stopped_number}</span>
                ))}
            </div>

            <div className="betting-controls">
                <input
                    type="number"
                    value={betAmount}
                    onChange={(e) => setBetAmount(e.target.value)}
                    placeholder="Bet Amount (SOL)"
                />
                <div className="buttons">
                    <button onClick={() => placeBet('danger')} className="btn-red">Win 2X</button>
                    <button onClick={() => placeBet('green')} className="btn-green">Win 14X</button>
                    <button onClick={() => placeBet('black')} className="btn-black">Win 2X</button>
                </div>
            </div>

            <div className="players-list">
                <div className="red-players">
                    <h3>Red ({players.red.length})</h3>
                    {players.red.map((p, i) => <div key={i}>{p.name}: {p.bet_amount}</div>)}
                </div>
                <div className="green-players">
                    <h3>Green ({players.green.length})</h3>
                    {players.green.map((p, i) => <div key={i}>{p.name}: {p.bet_amount}</div>)}
                </div>
                <div className="black-players">
                    <h3>Black ({players.black.length})</h3>
                    {players.black.map((p, i) => <div key={i}>{p.name}: {p.bet_amount}</div>)}
                </div>
            </div>
        </div>
    );
};

export default RouletteGame;
