
import { execute, artifacts } from '@rocketh'

export default execute(
  async ({
    deploy,
    namedAccounts: { deployer },
    network,
    get,
  }) => {
    console.log(`🔄 Deploying EpixReverseRegistrar on ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)

    // Get permanent registrar deployment
    const permanentRegistrar = await get('PermanentRegistrar')
    console.log(`🏛️  Permanent Registrar: ${permanentRegistrar.address}`)

    const deployment = await deploy('EpixReverseRegistrar', {
      account: deployer,
      artifact: artifacts.EpixReverseRegistrar,
      args: [permanentRegistrar.address],
    })

    console.log(`✅ EpixReverseRegistrar deployed to: ${deployment.address}`)
    console.log(`🤖 Reverse registrar will be tested automatically in final automation step`)

    return deployment
  },
  {
    id: 'deploy_epix_reverse_registrar',
    tags: ['EpixReverseRegistrar', 'permanent', 'reverse'],
    dependencies: ['PermanentRegistrar'],
  }
)
