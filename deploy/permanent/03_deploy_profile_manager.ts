
import { execute, artifacts } from '@rocketh'

export default execute(
  async ({
    deploy,
    namedAccounts: { deployer },
    network,
    get,
  }) => {
    console.log(`🎨 Deploying EpixProfileManager on ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)

    // Get permanent registrar deployment
    const permanentRegistrar = await get('PermanentRegistrar')
    console.log(`🏛️  Permanent Registrar: ${permanentRegistrar.address}`)

    const deployment = await deploy('EpixProfileManager', {
      account: deployer,
      artifact: artifacts.EpixProfileManager,
      args: [permanentRegistrar.address],
    })

    console.log(`✅ EpixProfileManager deployed to: ${deployment.address}`)
    console.log(`🤖 Profile manager will be tested automatically in final automation step`)

    return deployment
  },
  {
    id: 'deploy_epix_profile_manager',
    tags: ['EpixProfileManager', 'permanent', 'profiles'],
    dependencies: ['PermanentRegistrar'],
  }
)
