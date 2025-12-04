# Play To Contribute: A DeSci Revolution 🎮🔬

Play To Contribute is an innovative "play-to-contribute" platform that harnesses **Zama's Fully Homomorphic Encryption technology** to gamify scientific research projects. By transforming complex data annotation tasks into enjoyable FHE-encrypted mini-games, players can actively contribute to scientific studies while earning rewards like NFTs or tokens. This platform bridges the gap between gaming and scientific contribution, empowering users to make a difference in the world of research.

## Identifying the Challenge 🚧

Traditional scientific research often suffers from low engagement from the public and high barriers to participation. Complex data tasks and the necessity for expertise can deter potential contributors, leaving invaluable research efforts under-resourced. Moreover, the need for privacy and security in handling sensitive research data has become a critical concern. 

## The Power of FHE 🔐

Using **Zama's open-source libraries** such as **Concrete** and the **zama-fhe SDK**, the Play To Contribute platform incorporates Fully Homomorphic Encryption (FHE) to protect users' contributions. This allows players to securely engage in data annotation and manipulation without revealing sensitive information. With FHE, users can enjoy the game and contribute to research while ensuring that the data remains private and confidential throughout the process.

## Core Features 🌟

- **Gamified Contribution**: Transform tedious scientific tasks into engaging mini-games, making research fun and accessible.
- **FHE Encryption**: All contributions (game outcomes) are securely encrypted using FHE, maintaining the confidentiality of sensitive data.
- **Incentive Structure**: Participants can earn NFTs or tokens as rewards for their contributions, enhancing motivation and engagement.
- **Leaderboards**: Users can monitor their contributions via dynamic leaderboards, fostering healthy competition and community involvement.
- **Educational Elements**: Players gain insights about scientific research through immersive gameplay, bridging the gap between entertainment and education.

## Technology Stack 🛠️

- **Zama FHE SDK**: Core component providing fully homomorphic encryption capabilities.
- **Node.js**: Server-side JavaScript runtime for building the application.
- **Hardhat**: Development environment for Ethereum smart contracts.
- **Solidity**: Programming language for writing smart contracts on the blockchain.
- **Web3.js**: Library for interacting with the Ethereum blockchain.

## Project Structure 📁

```plaintext
Play_To_Contribute_DeSci/
├── contracts/
│   └── Play_To_Contribute.sol
├── src/
│   ├── index.js
│   ├── gameLogic.js
│   └── utils.js
├── tests/
│   └── Play_To_Contribute.test.js
├── package.json
└── README.md
```

## Getting Started 🚀

To set up the Play To Contribute platform on your local machine:

1. Ensure you have **Node.js** installed. Download it from the official website if you haven’t already.
2. Ensure you have **Hardhat** installed. You can set it up by following the guidelines in its official documentation.
3. Download the project files to your local environment (do not use `git clone`).
4. Navigate to the project directory in your terminal.
5. Run the following command to install the required dependencies:

```bash
npm install
```

This command will fetch all necessary packages, including Zama’s FHE libraries.

## Building and Running the Project 🔄

To compile and test the smart contracts, follow these commands:

1. **Compile the contracts**:
   ```bash
   npx hardhat compile
   ```

2. **Run the tests**:
   ```bash
   npx hardhat test
   ```

3. **Deploy the contracts** (to a local network):
   ```bash
   npx hardhat run scripts/deploy.js
   ```

4. **Start the development server** (if applicable):
   ```bash
   npm start
   ```

## Example Usage 📝

The following code snippet showcases how to initiate a game session and submit a contribution securely:

```javascript
const { startGame, submitContribution } = require('./gameLogic.js');

async function main() {
    const gameSession = await startGame(playerId);

    // Player contributes to the scientific task
    const result = await submitContribution(gameSession.id, contributionData);

    console.log(`Contribution ${result ? 'submitted' : 'failed'}.`);
}

main().catch(console.error);
```

## Acknowledgements 🙌

### Powered by Zama

This project is deeply rooted in the pioneering work of the Zama team, whose groundbreaking tools and open-source libraries facilitate the development of confidential blockchain applications. Their contributions make it possible for projects like Play To Contribute to thrive and revolutionize the fields of scientific research and gaming.

Thank you, Zama, for enabling developers to create engaging and secure applications that make a real difference in the world.
