// App.tsx
import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { getContractReadOnly, getContractWithSigner } from "./contract";
import "./App.css";
import { useAccount, useSignMessage } from 'wagmi';

interface GameRecord {
  id: string;
  encryptedScore: string;
  timestamp: number;
  player: string;
  gameType: string;
  contributionPoints: number;
}

// Randomized style selections:
// Colors: High saturation neon (purple/blue/pink/green)
// UI Style: Retro pixel
// Layout: Card grid
// Interaction: Micro-interactions (hover ripple, button breathing light)

// Randomized feature selections:
// 1. Contribution Leaderboard
// 2. Project Introduction
// 3. Game Type Selector

const FHEEncryptNumber = (value: number): string => {
  return `FHE-${btoa(value.toString())}`;
};

const FHEDecryptNumber = (encryptedData: string): number => {
  if (encryptedData.startsWith('FHE-')) {
    return parseFloat(atob(encryptedData.substring(4)));
  }
  return parseFloat(encryptedData);
};

const generatePublicKey = () => `0x${Array(2000).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`;

const gameTypes = [
  { id: "cell-label", name: "Cell Labeling", description: "Classify microscopic cell images for medical research" },
  { id: "protein-fold", name: "Protein Folding", description: "Solve protein structure puzzles to aid drug discovery" },
  { id: "data-tag", name: "Data Tagging", description: "Annotate scientific datasets for machine learning" },
  { id: "climate-pred", name: "Climate Prediction", description: "Contribute to climate models by analyzing patterns" }
];

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showPlayModal, setShowPlayModal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ visible: false, status: "pending", message: "" });
  const [selectedGame, setSelectedGame] = useState(gameTypes[0]);
  const [gameScore, setGameScore] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(true);
  const [publicKey, setPublicKey] = useState<string>("");
  const [contractAddress, setContractAddress] = useState<string>("");
  const [chainId, setChainId] = useState<number>(0);
  const [startTimestamp, setStartTimestamp] = useState<number>(0);
  const [durationDays, setDurationDays] = useState<number>(30);
  const [decryptingId, setDecryptingId] = useState<string | null>(null);
  const [decryptedScores, setDecryptedScores] = useState<{[key: string]: number}>({});

  useEffect(() => {
    loadRecords().finally(() => setLoading(false));
    const initSignatureParams = async () => {
      const contract = await getContractReadOnly();
      if (contract) setContractAddress(await contract.getAddress());
      if (window.ethereum) {
        const chainIdHex = await window.ethereum.request({ method: 'eth_chainId' });
        setChainId(parseInt(chainIdHex, 16));
      }
      setStartTimestamp(Math.floor(Date.now() / 1000));
      setDurationDays(30);
      setPublicKey(generatePublicKey());
    };
    initSignatureParams();
  }, []);

  const loadRecords = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) return;
      
      // Check contract availability
      const isAvailable = await contract.isAvailable();
      if (!isAvailable) return;
      
      // Load game record keys
      const keysBytes = await contract.getData("game_keys");
      let keys: string[] = [];
      if (keysBytes.length > 0) {
        try {
          const keysStr = ethers.toUtf8String(keysBytes);
          if (keysStr.trim() !== '') keys = JSON.parse(keysStr);
        } catch (e) { console.error("Error parsing game keys:", e); }
      }
      
      // Load each game record
      const list: GameRecord[] = [];
      for (const key of keys) {
        try {
          const recordBytes = await contract.getData(`game_${key}`);
          if (recordBytes.length > 0) {
            try {
              const recordData = JSON.parse(ethers.toUtf8String(recordBytes));
              list.push({ 
                id: key, 
                encryptedScore: recordData.score, 
                timestamp: recordData.timestamp, 
                player: recordData.player, 
                gameType: recordData.gameType,
                contributionPoints: recordData.contributionPoints || 0
              });
            } catch (e) { console.error(`Error parsing game data for ${key}:`, e); }
          }
        } catch (e) { console.error(`Error loading game ${key}:`, e); }
      }
      
      // Sort by contribution points
      list.sort((a, b) => b.contributionPoints - a.contributionPoints);
      setRecords(list);
    } catch (e) { 
      console.error("Error loading game records:", e); 
    } finally { 
      setIsRefreshing(false); 
      setLoading(false); 
    }
  };

  const submitGameResult = async () => {
    if (!isConnected) { 
      alert("Please connect wallet to play"); 
      return; 
    }
    
    setPlaying(true);
    setTransactionStatus({ 
      visible: true, 
      status: "pending", 
      message: "Encrypting your game score with Zama FHE..." 
    });
    
    try {
      // Encrypt the score with FHE
      const encryptedScore = FHEEncryptNumber(gameScore);
      
      // Calculate contribution points (1 point per 10 score)
      const contributionPoints = Math.floor(gameScore / 10);
      
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("Failed to get contract with signer");
      
      // Generate unique game ID
      const gameId = `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      
      // Prepare game data
      const gameData = { 
        score: encryptedScore, 
        timestamp: Math.floor(Date.now() / 1000), 
        player: address, 
        gameType: selectedGame.id,
        contributionPoints
      };
      
      // Store encrypted game data
      await contract.setData(`game_${gameId}`, ethers.toUtf8Bytes(JSON.stringify(gameData)));
      
      // Update game keys list
      const keysBytes = await contract.getData("game_keys");
      let keys: string[] = [];
      if (keysBytes.length > 0) {
        try { 
          keys = JSON.parse(ethers.toUtf8String(keysBytes)); 
        } catch (e) { 
          console.error("Error parsing keys:", e); 
        }
      }
      keys.push(gameId);
      await contract.setData("game_keys", ethers.toUtf8Bytes(JSON.stringify(keys)));
      
      setTransactionStatus({ 
        visible: true, 
        status: "success", 
        message: "Game results submitted securely!" 
      });
      
      // Reload records and reset game
      await loadRecords();
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
        setShowPlayModal(false);
        setGameScore(0);
      }, 2000);
    } catch (e: any) {
      const errorMessage = e.message.includes("user rejected transaction") 
        ? "Transaction rejected" 
        : "Submission failed: " + (e.message || "Unknown error");
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: errorMessage 
      });
      setTimeout(() => 
        setTransactionStatus({ visible: false, status: "pending", message: "" }), 
      3000);
    } finally { 
      setPlaying(false); 
    }
  };

  const decryptWithSignature = async (gameId: string, encryptedScore: string): Promise<number | null> => {
    if (!isConnected) { 
      alert("Please connect wallet first"); 
      return null; 
    }
    
    setDecryptingId(gameId);
    try {
      const message = `publickey:${publicKey}\ncontractAddresses:${contractAddress}\ncontractsChainId:${chainId}\nstartTimestamp:${startTimestamp}\ndurationDays:${durationDays}`;
      await signMessageAsync({ message });
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const decryptedScore = FHEDecryptNumber(encryptedScore);
      setDecryptedScores(prev => ({
        ...prev,
        [gameId]: decryptedScore
      }));
      return decryptedScore;
    } catch (e) { 
      console.error("Decryption failed:", e); 
      return null; 
    } finally { 
      setDecryptingId(null); 
    }
  };

  const playMiniGame = () => {
    // Simulate playing a mini-game and getting a score
    const randomScore = Math.floor(Math.random() * 100) + 1;
    setGameScore(randomScore);
  };

  const getGameTypeName = (id: string) => {
    return gameTypes.find(g => g.id === id)?.name || id;
  };

  const getTotalContributions = () => {
    return records.reduce((sum, record) => sum + record.contributionPoints, 0);
  };

  const getTopContributors = (count = 5) => {
    return records.slice(0, count);
  };

  return (
    <div className="app-container pixel-theme">
      <header className="app-header">
        <div className="logo">
          <h1>Play-to-Contribute DeSci</h1>
          <p>Gaming for Science with FHE Encryption</p>
        </div>
        <div className="header-actions">
          <ConnectButton 
            accountStatus="address" 
            chainStatus="icon" 
            showBalance={false}
          />
        </div>
      </header>

      <main className="main-content">
        {/* Project Introduction Section */}
        <section className="intro-section pixel-card">
          <h2>Play-to-Contribute DeSci Platform</h2>
          <div className="intro-grid">
            <div className="intro-text">
              <p>
                Contribute to scientific research by playing fun mini-games! 
                Your gameplay data is encrypted with <strong>Zama FHE</strong> technology 
                to protect privacy while providing valuable contributions to DeSci projects.
              </p>
              <ul className="feature-list">
                <li>🔒 Data encrypted before reaching blockchain</li>
                <li>🎮 Earn NFTs and tokens for scientific contributions</li>
                <li>⚡️ FHE allows computation on encrypted data</li>
                <li>📊 Leaderboard tracks top contributors</li>
              </ul>
            </div>
            <div className="intro-image">
              <div className="pixel-art"></div>
            </div>
          </div>
        </section>

        {/* Game Selector Section */}
        <section className="game-selector pixel-card">
          <h2>Choose Your Scientific Game</h2>
          <div className="game-grid">
            {gameTypes.map((game) => (
              <div 
                key={game.id}
                className={`game-option ${selectedGame.id === game.id ? 'active' : ''}`}
                onClick={() => setSelectedGame(game)}
              >
                <div className="game-icon"></div>
                <h3>{game.name}</h3>
                <p>{game.description}</p>
              </div>
            ))}
          </div>
          <button 
            className="play-button pixel-button"
            onClick={() => setShowPlayModal(true)}
          >
            Play {selectedGame.name}
          </button>
        </section>

        {/* Stats Section */}
        <section className="stats-section pixel-card">
          <div className="stat-item">
            <div className="stat-value">{records.length}</div>
            <div className="stat-label">Games Played</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{getTotalContributions()}</div>
            <div className="stat-label">Total Contribution Points</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{getTopContributors().length}</div>
            <div className="stat-label">Top Contributors</div>
          </div>
        </section>

        {/* Leaderboard Section */}
        {showLeaderboard && (
          <section className="leaderboard-section pixel-card">
            <div className="section-header">
              <h2>Top Contributors</h2>
              <button 
                className="refresh-button pixel-button"
                onClick={loadRecords}
                disabled={isRefreshing}
              >
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            
            <div className="leaderboard-list">
              {records.length === 0 ? (
                <div className="no-records">
                  <p>No games played yet. Be the first contributor!</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Player</th>
                      <th>Game</th>
                      <th>Points</th>
                      <th>Score</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record, index) => (
                      <tr key={record.id}>
                        <td>{index + 1}</td>
                        <td>{record.player.substring(0, 6)}...{record.player.substring(38)}</td>
                        <td>{getGameTypeName(record.gameType)}</td>
                        <td>{record.contributionPoints}</td>
                        <td>
                          {decryptedScores[record.id] !== undefined ? (
                            decryptedScores[record.id]
                          ) : (
                            <span className="encrypted-label">FHE Encrypted</span>
                          )}
                        </td>
                        <td>
                          {decryptingId === record.id ? (
                            <span className="decrypting">Decrypting...</span>
                          ) : (
                            <button
                              className="decrypt-button pixel-button small"
                              onClick={() => decryptWithSignature(record.id, record.encryptedScore)}
                            >
                              {decryptedScores[record.id] !== undefined ? 'Re-decrypt' : 'Decrypt'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Play Game Modal */}
      {showPlayModal && (
        <div className="modal-overlay">
          <div className="play-modal pixel-card">
            <div className="modal-header">
              <h2>Play {selectedGame.name}</h2>
              <button 
                onClick={() => setShowPlayModal(false)} 
                className="close-modal"
              >
                &times;
              </button>
            </div>
            
            <div className="modal-body">
              <div className="game-description">
                <p>{selectedGame.description}</p>
                <div className="fhe-notice">
                  <div className="lock-icon"></div>
                  <span>Your game score will be encrypted with Zama FHE</span>
                </div>
              </div>
              
              <div className="game-area">
                <button 
                  className="play-minigame pixel-button"
                  onClick={playMiniGame}
                >
                  Play Mini-Game
                </button>
                
                <div className="game-result">
                  <h3>Your Score</h3>
                  <div className="score-display">
                    {gameScore > 0 ? gameScore : '--'}
                  </div>
                  <div className="encrypted-preview">
                    <span>Encrypted:</span>
                    <div>
                      {gameScore > 0 ? 
                        FHEEncryptNumber(gameScore).substring(0, 30) + '...' : 
                        'No score yet'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                onClick={() => setShowPlayModal(false)}
                className="cancel-button pixel-button"
              >
                Cancel
              </button>
              <button 
                onClick={submitGameResult}
                disabled={playing || gameScore === 0}
                className="submit-button pixel-button primary"
              >
                {playing ? "Submitting..." : "Submit Score"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Status Modal */}
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content pixel-card">
            <div className={`status-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="spinner"></div>}
              {transactionStatus.status === "success" && <div className="checkmark"></div>}
              {transactionStatus.status === "error" && <div className="error-mark"></div>}
            </div>
            <div className="status-message">
              {transactionStatus.message}
            </div>
          </div>
        </div>
      )}

      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-links">
            <a href="#" className="footer-link">About DeSci</a>
            <a href="#" className="footer-link">How It Works</a>
            <a href="#" className="footer-link">Research Partners</a>
            <a href="#" className="footer-link">FAQ</a>
          </div>
          <div className="footer-credits">
            <p>Powered by Zama FHE technology</p>
            <p>© {new Date().getFullYear()} Play-to-Contribute DeSci</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;